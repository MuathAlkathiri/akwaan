import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import sharp from 'sharp';
import { inspectImageBytes } from '../../../infrastructure/media/image-bytes.inspector';
import { validateOddPieceHotspotPayload } from '../../world-content/domain/odd-piece-content.policy';
import { BudgetExceededError } from '../domain/content-engine.constants';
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
import {
  ENGINE_IMAGE_MAX_BYTES,
  EngineImageIngestionService,
} from '../infrastructure/engine-image-ingestion.service';
import { ImageDownloadService } from '../../ai-agent/infrastructure/assets/image-download.service';
import { EngineBudgetService } from './engine-budget.service';
import {
  MediaLibraryEntryView,
  MediaLibraryService,
} from './media-library.service';
import { MediaVisualCheckService } from './media-visual-check.service';
import {
  cropDonorPart,
  OddPieceMediaEnrichmentService,
} from './odd-piece-media-enrichment.service';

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
  const validMaskPng = makeRectMaskPng(100, 80, 30, 20, 60, 50);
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
        | (Pick<MediaVisualCheckService, 'isAvailable' | 'checkOddPieceOriginal'> &
            Partial<Pick<MediaVisualCheckService, 'checkOddPieceEdit'>>)
        | null;
      downloader?: ImageDownloadService;
      budget?:
        | Pick<EngineBudgetService, 'reserve' | 'settle'>
        | null;
      library?: Pick<MediaLibraryService, 'findVehiclePhotos'>;
      readStoredBytes?: jest.Mock;
      candidatesModel?: { find: jest.Mock };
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
        const inspected = inspectImageBytes(bytes, {
          maxBytes: ENGINE_IMAGE_MAX_BYTES,
        });
        return {
          status: 'resolved' as const,
          asset: {
            url: `/uploads/world-content/content-items/engine-${hash}${inspected.extension}`,
            mimetype: inspected.mimetype,
            width: inspected.width,
            height: inspected.height,
            sha256: hash,
          },
          provenance: { acquisition, ...provenance },
          rights: { status: 'UNKNOWN' as const, source: 'unrecorded' as const },
          storage: {
            objectKey: `world-content/content-items/engine-${hash}${inspected.extension}`,
            mirrored: true,
            reusedLocalFile: false,
          },
        };
      }),
      readStoredBytes:
        overrides.readStoredBytes ??
        jest.fn(async () => ({
          bytes: originalPng,
          mimetype: 'image/png',
        })),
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

    const budget =
      overrides.budget === null
        ? undefined
        : (overrides.budget ?? {
            reserve: jest.fn(async (req) => ({
              reservedMicros: pricing.imageCostMicros(
                req.provider,
                req.model,
                req.expected.images ?? 1,
              ),
            })),
            settle: jest.fn(async () => ({
              actualMicros: 0,
              usageSource: 'reported' as const,
              exceededReservation: false,
            })),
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
      budget as unknown as EngineBudgetService | undefined,
      overrides.library as unknown as MediaLibraryService | undefined,
      overrides.candidatesModel as never,
    );

    return {
      service,
      discovery,
      segmentation,
      editing,
      ingestion,
      downloader,
      visualCheck,
      budget,
    };
  };

  it('records the second lamp of a pair as a second answer area', async () => {
    const data = new Uint8Array(100 * 80 * 4);
    for (let y = 0; y < 80; y++) {
      for (let x = 0; x < 100; x++) {
        const inside =
          (x >= 10 && x < 30 && y >= 30 && y < 50) ||
          (x >= 65 && x < 82 && y >= 32 && y < 48);
        const i = (y * 100 + x) * 4;
        data[i] = data[i + 1] = data[i + 2] = inside ? 255 : 0;
        data[i + 3] = 255;
      }
    }
    const { service } = buildHarness(
      {},
      { maskPng: encodePng({ width: 100, height: 80, data } as RgbaImage) },
    );

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-pair',
      jobId: 'job-pair',
      scopeKey: 'german-cars',
      intent: { ...INTENT, intruderPartIdentity: 'headlights-pair' },
    });

    const hotspot = outcome.draftSetPatch['draft.mechanicPayload.hotspot'] as {
      polygon: { x: number; y: number }[];
      secondaryPolygon?: { x: number; y: number }[];
    };
    expect(hotspot.secondaryPolygon).toBeDefined();
    const xs = (p: { x: number }[]) => p.map((point) => point.x);
    expect(Math.max(...xs(hotspot.polygon))).toBeLessThan(0.35);
    expect(Math.min(...xs(hotspot.secondaryPolygon!))).toBeGreaterThan(0.6);
  });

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

  describe('post-edit check', () => {
    const rejected = {
      status: 'rejected' as const,
      issues: ['added logo or text'],
      reason: 'A Ford oval sits on the new grille.',
    };
    const clear = { status: 'clear' as const, issues: [] };

    it('redoes a rejected edit once with the feedback and keeps the clean redo', async () => {
      const checkOddPieceEdit = jest
        .fn()
        .mockResolvedValueOnce(rejected)
        .mockResolvedValueOnce(clear);
      const { service, editing } = buildHarness(
        {},
        {
          visualCheck: {
            isAvailable: jest.fn(() => true),
            checkOddPieceOriginal: jest.fn(async () => PASSING_CHECK),
            checkOddPieceEdit,
          },
        },
      );

      const outcome = await service.enrichCandidate({
        candidateId: 'cand-redo',
        jobId: 'job-redo',
        intent: INTENT,
      });

      expect(editing.editImage).toHaveBeenCalledTimes(2);
      const [, redoCall] = (editing.editImage as jest.Mock).mock.calls;
      expect(redoCall[0].instruction).toContain(
        'A previous attempt was rejected: added logo or text',
      );
      expect(checkOddPieceEdit).toHaveBeenCalledTimes(2);
      expect(checkOddPieceEdit.mock.calls[0][0].reservationKey).toBe(
        'cand-redo:modified-image:check',
      );
      expect(checkOddPieceEdit.mock.calls[1][0].reservationKey).toBe(
        'cand-redo:modified-image:check:redo',
      );
      expect(
        outcome.mediaPlan.find((s) => s.slotKey === 'modified-image')?.status,
      ).toBe('resolved');
    });

    it('fails the slot when the redo is rejected too', async () => {
      const checkOddPieceEdit = jest.fn(async () => ({
        ...rejected,
        issues: ['added logo or text', 'damage around the part'],
      }));
      const { service, editing } = buildHarness(
        {},
        {
          visualCheck: {
            isAvailable: jest.fn(() => true),
            checkOddPieceOriginal: jest.fn(async () => PASSING_CHECK),
            checkOddPieceEdit,
          },
        },
      );

      const outcome = await service.enrichCandidate({
        candidateId: 'cand-rej',
        jobId: 'job-rej',
        intent: INTENT,
      });

      expect(editing.editImage).toHaveBeenCalledTimes(2);
      const slot = outcome.mediaPlan.find((s) => s.slotKey === 'modified-image');
      expect(slot?.status).toBe('failed');
      expect(slot?.failureReason).toBe('ODD_PIECE_EDIT_REJECTED');
      expect(slot?.failureDetail).toContain('added logo or text');
      expect(slot?.failureDetail).toContain('Ford oval');
    });

    const withBoxes = (
      extra: Partial<NonNullable<MediaVisualCheck['oddPieceCheck']>>,
    ): MediaVisualCheck => ({
      ...PASSING_CHECK,
      oddPieceCheck: { ...PASSING_CHECK.oddPieceCheck!, ...extra },
    });
    // Red on the left 60 columns (original x < 50), untouched on the right.
    const halfEditedPng = (() => {
      const w = 120;
      const h = 96;
      const data = new Uint8Array(w * h * 4);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const red = x < 60;
          data[i] = red ? 220 : 40;
          data[i + 1] = red ? 40 : 60;
          data[i + 2] = red ? 30 : 80;
          data[i + 3] = 255;
        }
      }
      return encodePng({ width: w, height: h, data } as RgbaImage);
    })();
    const twoInstances = [
      { x: 0.3, y: 0.25, width: 0.12, height: 0.3 },
      { x: 0.53, y: 0.25, width: 0.07, height: 0.3 },
    ];

    it('measures every instance and redoes when one was left unchanged', async () => {
      const editImage = jest
        .fn()
        .mockResolvedValueOnce({
          imageBytes: halfEditedPng,
          mimetype: 'image/png',
          provider: 'openrouter',
          model: 'gemini-2.5-flash-image',
        })
        .mockResolvedValueOnce({
          imageBytes: editedPng,
          mimetype: 'image/png',
          provider: 'openrouter',
          model: 'gemini-2.5-flash-image',
        });
      const checkOddPieceEdit = jest.fn(async () => clear);
      const { service } = buildHarness(
        {},
        {
          editing: {
            providerName: 'openrouter',
            modelName: 'gemini-2.5-flash-image',
            editImage,
          },
          visualCheck: {
            isAvailable: jest.fn(() => true),
            checkOddPieceOriginal: jest.fn(async () =>
              withBoxes({ partBoxes: twoInstances }),
            ),
            checkOddPieceEdit,
          },
        },
      );

      const outcome = await service.enrichCandidate({
        candidateId: 'cand-inst',
        jobId: 'job-inst',
        intent: INTENT,
      });

      expect(editImage).toHaveBeenCalledTimes(2);
      expect(editImage.mock.calls[1][0].instruction).toMatch(
        /front grille was not changed \(only \d+% of it differs\)/,
      );
      // The pixel check settled the first edit; only the redo went to vision.
      expect(checkOddPieceEdit).toHaveBeenCalledTimes(1);
      expect(
        outcome.mediaPlan.find((s) => s.slotKey === 'modified-image')?.status,
      ).toBe('resolved');
    });

    it("keeps the car's own badge pixels whatever the edit drew there", async () => {
      const { service, ingestion } = buildHarness(
        {},
        {
          visualCheck: {
            isAvailable: jest.fn(() => true),
            checkOddPieceOriginal: jest.fn(async () =>
              withBoxes({
                badgeBoxes: [{ x: 0.42, y: 0.35, width: 0.06, height: 0.08 }],
              }),
            ),
            checkOddPieceEdit: jest.fn(async () => clear),
          },
        },
      );

      const outcome = await service.enrichCandidate({
        candidateId: 'cand-badge',
        jobId: 'job-badge',
        intent: INTENT,
      });
      expect(
        outcome.mediaPlan.find((s) => s.slotKey === 'modified-image')?.status,
      ).toBe('resolved');

      const ingested = (ingestion.ingestBytes as jest.Mock).mock.calls[1][0] as {
        bytes: Buffer;
      };
      const { data, info } = await sharp(ingested.bytes)
        .raw()
        .toBuffer({ resolveWithObject: true });
      const px = (x: number, y: number) => {
        const i = (y * info.width + x) * info.channels;
        return [data[i], data[i + 1], data[i + 2]];
      };
      const [r] = px(45, 31); // badge centre: original blue-grey
      expect(r).toBeLessThan(80);
      const [r2] = px(33, 45); // rest of the grille: edited red
      expect(r2).toBeGreaterThan(150);
    });

    it('keeps a grille whose only fault is the donor logo as an easy question', async () => {
      const checkOddPieceEdit = jest.fn(async () => rejected);
      const { service, editing } = buildHarness(
        {},
        {
          visualCheck: {
            isAvailable: jest.fn(() => true),
            checkOddPieceOriginal: jest.fn(async () => PASSING_CHECK),
            checkOddPieceEdit,
          },
        },
      );

      const outcome = await service.enrichCandidate({
        candidateId: 'cand-logo',
        jobId: 'job-logo',
        intent: INTENT,
      });

      expect(editing.editImage).toHaveBeenCalledTimes(2);
      expect(
        outcome.mediaPlan.find((s) => s.slotKey === 'modified-image')?.status,
      ).toBe('resolved');
      expect(outcome.draftSetPatch['draft.mechanicPayload.difficulty']).toBe(
        'easy',
      );
      expect(outcome.warnings).toContain('ODD_PIECE_DONOR_LOGO_VISIBLE');
    });

    it('never keeps a logo-only fault on parts other than the grille', async () => {
      const checkOddPieceEdit = jest.fn(async () => rejected);
      const { service } = buildHarness(
        {},
        {
          visualCheck: {
            isAvailable: jest.fn(() => true),
            checkOddPieceOriginal: jest.fn(async () => PASSING_CHECK),
            checkOddPieceEdit,
          },
        },
      );

      const outcome = await service.enrichCandidate({
        candidateId: 'cand-logo-lamp',
        jobId: 'job-logo-lamp',
        intent: {
          ...INTENT,
          intruderPartIdentity: 'headlights-pair',
          segmentationPrompt: 'headlights',
        },
      });

      const slot = outcome.mediaPlan.find((s) => s.slotKey === 'modified-image');
      expect(slot?.failureReason).toBe('ODD_PIECE_EDIT_REJECTED');
    });

    it('keeps the first edit when the check could not run', async () => {
      const checkOddPieceEdit = jest.fn(async () => ({
        status: 'unchecked' as const,
        issues: [],
      }));
      const { service, editing } = buildHarness(
        {},
        {
          visualCheck: {
            isAvailable: jest.fn(() => true),
            checkOddPieceOriginal: jest.fn(async () => PASSING_CHECK),
            checkOddPieceEdit,
          },
        },
      );

      const outcome = await service.enrichCandidate({
        candidateId: 'cand-unc',
        jobId: 'job-unc',
        intent: INTENT,
      });

      expect(editing.editImage).toHaveBeenCalledTimes(1);
      expect(
        outcome.mediaPlan.find((s) => s.slotKey === 'modified-image')?.status,
      ).toBe('resolved');
    });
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

  it('aborts BEFORE paying for the edit when a grille mask covers far more than a grille', async () => {
    // 50x40 of 100x80 = 25%: above the 15% front-grille cap.
    const { service, editing } = buildHarness(
      {},
      { maskPng: makeRectMaskPng(100, 80, 20, 20, 70, 60) },
    );

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-wide-mask',
      jobId: 'job-1',
      intent: INTENT,
    });

    expect(editing.editImage).not.toHaveBeenCalled();
    const modifiedSlot = outcome.mediaPlan.find(
      (s) => s.slotKey === 'modified-image',
    );
    expect(modifiedSlot?.status).toBe('failed');
    expect(modifiedSlot?.failureReason).toBe('MASK_AREA_TOO_LARGE');
    expect(modifiedSlot?.failureDetail).toMatch(/0\.2500 exceeds maximum 0\.15/);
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

  it('always pixel-locks non-PNG and odd-size edit results (within 6% aspect ratio) to original dimensions, runs QA, and encodes high-quality JPEG stored as .jpg / image/jpeg', async () => {
    const originalJpeg = await sharp(originalPng).jpeg({ quality: 95 }).toBuffer();
    // 121x96 has aspect 1.2604 vs 100x80 aspect 1.25 (~0.83% diff, within 6%), encoded as WebP
    const oddSizeEditedWebp = await sharp(makeSolidPng(121, 96, [220, 40, 30, 255]))
      .webp({ quality: 95 })
      .toBuffer();

    const downloader = {
      fetchImage: jest.fn(async (url: string) => ({
        bytes: originalJpeg,
        image: {
          mimetype: 'image/jpeg' as const,
          extension: '.jpg' as const,
          width: 100,
          height: 80,
        },
        requestedUrl: url,
        finalUrl: url,
        redirects: [],
        contentType: 'image/jpeg',
      })),
    } as unknown as ImageDownloadService;

    const { service, ingestion } = buildHarness(
      {},
      {
        downloader,
        editedBytes: oddSizeEditedWebp,
      },
    );

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-non-png-odd-size',
      jobId: 'job-1',
      intent: { ...INTENT, intruderSearchQuery: undefined },
    });

    const modifiedSlot = outcome.mediaPlan.find(
      (s) => s.slotKey === 'modified-image',
    );
    expect(modifiedSlot?.status).toBe('resolved');
    expect(modifiedSlot?.asset?.mimetype).toBe('image/jpeg');
    expect(modifiedSlot?.asset?.url).toMatch(/\.jpg$/);
    expect(modifiedSlot?.asset?.width).toBe(100);
    expect(modifiedSlot?.asset?.height).toBe(80);

    // Second ingestBytes call is the modified image: must be JPEG at exact original 100x80, under limit
    const modifiedIngestArg = (ingestion.ingestBytes as jest.Mock).mock
      .calls[1][0] as { bytes: Buffer };
    expect(modifiedIngestArg.bytes.length).toBeLessThanOrEqual(
      ENGINE_IMAGE_MAX_BYTES,
    );
    const modifiedMeta = await sharp(modifiedIngestArg.bytes).metadata();
    expect(modifiedMeta.format).toBe('jpeg');
    expect(modifiedMeta.width).toBe(100);
    expect(modifiedMeta.height).toBe(80);

    // Pixel-lock verification: corner (0,0) matches original JPEG decoded pixel within JPEG rounding;
    // center of mask (45,35) carries edited red pixel.
    const origRaw = await sharp(originalJpeg).ensureAlpha().raw().toBuffer();
    const modRaw = await sharp(modifiedIngestArg.bytes)
      .ensureAlpha()
      .raw()
      .toBuffer();
    for (let c = 0; c < 3; c += 1) {
      expect(Math.abs(modRaw[c] - origRaw[c])).toBeLessThanOrEqual(3);
    }
    expect(modRaw[3]).toBe(255);
    const centerIdx = (35 * 100 + 45) * 4;
    expect(modRaw[centerIdx]).toBeGreaterThan(180);
    expect(modRaw[centerIdx + 2]).toBeLessThan(80);
  });

  it('fails with ODD_PIECE_IMAGE_DIMENSIONS_MISMATCH and both sizes in failureDetail when edited aspect ratio differs by more than 2%', async () => {
    // Original is 100x80 (1.25), edited is 100x100 (1.0 -> 20% aspect mismatch)
    const wrongAspectEdited = makeSolidPng(100, 100, [220, 40, 30, 255]);
    const { service } = buildHarness({}, { editedBytes: wrongAspectEdited });

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-aspect-mismatch',
      jobId: 'job-1',
      intent: { ...INTENT, intruderSearchQuery: undefined },
    });

    const modifiedSlot = outcome.mediaPlan.find(
      (s) => s.slotKey === 'modified-image',
    );
    expect(modifiedSlot).toMatchObject({
      status: 'failed',
      failureReason: 'ODD_PIECE_IMAGE_DIMENSIONS_MISMATCH',
    });
    expect(modifiedSlot?.failureDetail).toContain('100x100');
    expect(modifiedSlot?.failureDetail).toContain('100x80');
  });

  it('resizes a differently sized segmentation mask with nearest-neighbour to match original size before compositing and QA', async () => {
    // Mask is half resolution (50x40) covering [15..30, 10..25] -> scales to [30..60, 20..50] on 100x80
    const halfResMaskPng = makeRectMaskPng(50, 40, 15, 10, 30, 25);
    const { service } = buildHarness({}, { maskPng: halfResMaskPng });

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-mask-resize',
      jobId: 'job-1',
      intent: { ...INTENT, intruderSearchQuery: undefined },
    });

    const modifiedSlot = outcome.mediaPlan.find(
      (s) => s.slotKey === 'modified-image',
    );
    expect(modifiedSlot?.status).toBe('resolved');
    expect(
      outcome.draftSetPatch['draft.mechanicPayload.hotspot'],
    ).toBeDefined();
  });

  it('runs Commons category deepcat queries before free-text queries when a vehicle category is resolved', async () => {
    const resolveVehicleCategory = jest.fn(async () => 'Chevrolet Corvette C7');
    const discoverImages = jest
      .fn()
      .mockResolvedValueOnce([
        makeCandidate(1, { title: 'File:Corvette_C7_interior_1.jpg' }),
      ])
      .mockResolvedValue([]);

    const { service } = buildHarness(
      {},
      {
        discovery: {
          providerName: 'wikimedia-commons',
          resolveVehicleCategory,
          discoverImages,
        },
      },
    );

    const outcome = await service.enrichCandidate({
      candidateId: 'cand-deepcat-first',
      jobId: 'job-1',
      intent: {
        ...INTENT,
        viewType: 'interior-cockpit',
        targetVehicleIdentity: 'chevrolet-corvette-c7-2014',
        targetSearchQuery: 'Chevrolet Corvette C7 interior photograph',
        intruderSearchQuery: undefined,
      },
    });

    expect(resolveVehicleCategory).toHaveBeenCalledWith(
      'chevrolet-corvette-c7-2014',
    );
    const queried = discoverImages.mock.calls.map(([q]) => q.query);
    expect(queried.slice(0, 3)).toEqual([
      'deepcat:"Chevrolet Corvette C7" interior',
      'deepcat:"Chevrolet Corvette C7" dashboard',
      'deepcat:"Chevrolet Corvette C7" cockpit',
    ]);
    expect(queried.slice(3)).toEqual([
      'Chevrolet Corvette C7 interior photograph',
      'Chevrolet Corvette C7 interior',
      'chevrolet corvette c7 dashboard',
      'chevrolet corvette c7 cockpit',
    ]);
    expect(
      outcome.mediaPlan.find((s) => s.slotKey === 'original-image')?.status,
    ).toBe('resolved');
  });

  it('falls back to existing free-text queries when category resolution or deepcat search fails on Commons', async () => {
    // Case 1: category resolution rejects
    const discoverOnCatErr = jest
      .fn()
      .mockResolvedValueOnce([
        makeCandidate(1, { title: 'File:Corvette_C7_interior.jpg' }),
      ])
      .mockResolvedValue([]);
    const harness1 = buildHarness(
      {},
      {
        discovery: {
          providerName: 'wikimedia-commons',
          resolveVehicleCategory: jest.fn(async () => {
            throw new MediaProviderError('DISCOVERY_HTTP_ERROR', '429');
          }),
          discoverImages: discoverOnCatErr,
        },
      },
    );
    const out1 = await harness1.service.enrichCandidate({
      candidateId: 'cand-cat-fallback',
      jobId: 'job-1',
      intent: {
        ...INTENT,
        viewType: 'interior-cockpit',
        targetVehicleIdentity: 'chevrolet-corvette-c7-2014',
        targetSearchQuery: 'Chevrolet Corvette C7 interior',
        intruderSearchQuery: undefined,
      },
    });
    expect(
      out1.mediaPlan.find((s) => s.slotKey === 'original-image')?.status,
    ).toBe('resolved');
    expect(discoverOnCatErr.mock.calls[0][0].query).toBe(
      'Chevrolet Corvette C7 interior',
    );

    // Case 2: deepcat search fails with rate-limit / invalid JSON -> falls back to free-text
    const discoverOnDeepcatErr = jest.fn(async ({ query }: { query: string }) => {
      if (query.startsWith('deepcat:')) {
        throw new MediaProviderError(
          'DISCOVERY_INVALID_RESPONSE',
          'Wikimedia Commons returned invalid JSON',
        );
      }
      if (query === 'Chevrolet Corvette C7 interior') {
        return [makeCandidate(2, { title: 'File:Corvette_C7_cockpit.jpg' })];
      }
      return [];
    });
    const harness2 = buildHarness(
      {},
      {
        discovery: {
          providerName: 'wikimedia-commons',
          resolveVehicleCategory: jest.fn(async () => 'Chevrolet Corvette C7'),
          discoverImages: discoverOnDeepcatErr,
        },
      },
    );
    const out2 = await harness2.service.enrichCandidate({
      candidateId: 'cand-deepcat-fallback',
      jobId: 'job-1',
      intent: {
        ...INTENT,
        viewType: 'interior-cockpit',
        targetVehicleIdentity: 'chevrolet-corvette-c7-2014',
        targetSearchQuery: 'Chevrolet Corvette C7 interior',
        intruderSearchQuery: undefined,
      },
    });
    expect(
      out2.mediaPlan.find((s) => s.slotKey === 'original-image')?.status,
    ).toBe('resolved');
    expect(
      discoverOnDeepcatErr.mock.calls.some(([q]) =>
        q.query.startsWith('deepcat:'),
      ),
    ).toBe(true);
    expect(
      discoverOnDeepcatErr.mock.calls.some(
        ([q]) => q.query === 'Chevrolet Corvette C7 interior',
      ),
    ).toBe(true);
  });

  describe('JPEG encoding & size cap fallback', () => {
    const makeNoisyPng = (width: number, height: number, seed: number): Buffer => {
      const data = new Uint8Array(width * height * 4);
      let state = seed >>> 0;
      const nextByte = () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return (state >>> 24) & 0xff;
      };
      for (let i = 0; i < width * height; i++) {
        data[i * 4] = nextByte();
        data[i * 4 + 1] = nextByte();
        data[i * 4 + 2] = nextByte();
        data[i * 4 + 3] = 255;
      }
      return encodePng({ width, height, data } as RgbaImage);
    };

    it('retries once at JPEG quality 85 when quality 92 exceeds maxModifiedImageBytes, and fails IMAGE_TOO_LARGE with byte size if still too big', async () => {
      const width = 200;
      const height = 160;
      const noisyOrig = makeNoisyPng(width, height, 42);
      const noisyEdit = makeNoisyPng(width, height, 999);
      const noisyMask = makeRectMaskPng(width, height, 50, 40, 120, 100);

      // Measure real Q92 and Q85 byte sizes for this deterministic noisy image
      const q92Ref = await sharp(noisyOrig)
        .flatten()
        .jpeg({ quality: 92, mozjpeg: true, chromaSubsampling: '4:4:4' })
        .toBuffer();
      const q85Ref = await sharp(noisyOrig)
        .flatten()
        .jpeg({ quality: 85, mozjpeg: true, chromaSubsampling: '4:4:4' })
        .toBuffer();
      expect(q92Ref.length).toBeGreaterThan(q85Ref.length);

      const makeDownloader = () =>
        ({
          fetchImage: jest.fn(async (url: string) => ({
            bytes: noisyOrig,
            image: {
              mimetype: 'image/png' as const,
              extension: '.png' as const,
              width,
              height,
            },
            requestedUrl: url,
            finalUrl: url,
            redirects: [],
            contentType: 'image/png',
          })),
        }) as unknown as ImageDownloadService;

      // Case 1: Cap sits between Q85 and Q92 -> Q92 exceeds, Q85 fallback succeeds
      const betweenCap = Math.floor((q92Ref.length + q85Ref.length) / 2);
      const fallbackHarness = buildHarness(
        {},
        {
          downloader: makeDownloader(),
          maskPng: noisyMask,
          editedBytes: noisyEdit,
        },
      );
      fallbackHarness.service.maxModifiedImageBytes = betweenCap;

      const fallbackOutcome = await fallbackHarness.service.enrichCandidate({
        candidateId: 'cand-jpeg-fallback',
        jobId: 'job-1',
        intent: { ...INTENT, intruderSearchQuery: undefined },
      });

      const fallbackSlot = fallbackOutcome.mediaPlan.find(
        (s) => s.slotKey === 'modified-image',
      );
      expect(fallbackSlot?.status).toBe('resolved');
      expect(fallbackSlot?.asset?.mimetype).toBe('image/jpeg');
      expect(fallbackSlot?.asset?.url).toMatch(/\.jpg$/);
      expect(fallbackSlot?.asset?.width).toBe(width);
      expect(fallbackSlot?.asset?.height).toBe(height);
      const ingestedFallback = (
        fallbackHarness.ingestion.ingestBytes as jest.Mock
      ).mock.calls[1][0] as { bytes: Buffer };
      expect(ingestedFallback.bytes.length).toBeLessThanOrEqual(betweenCap);

      // Case 2: Cap sits below even the quality-75 fallback -> fails IMAGE_TOO_LARGE
      const tooSmallCap = 1_000;
      const tooBigHarness = buildHarness(
        {},
        {
          downloader: makeDownloader(),
          maskPng: noisyMask,
          editedBytes: noisyEdit,
        },
      );
      tooBigHarness.service.maxModifiedImageBytes = tooSmallCap;

      const tooBigOutcome = await tooBigHarness.service.enrichCandidate({
        candidateId: 'cand-jpeg-too-large',
        jobId: 'job-1',
        intent: { ...INTENT, intruderSearchQuery: undefined },
      });

      const tooBigSlot = tooBigOutcome.mediaPlan.find(
        (s) => s.slotKey === 'modified-image',
      );
      expect(tooBigSlot?.status).toBe('failed');
      expect(tooBigSlot?.failureReason).toBe('IMAGE_TOO_LARGE');
      expect(tooBigSlot?.failureDetail).toMatch(/\d+ bytes/);
      // Original image was ingested once, modified image was never ingested
      expect(tooBigHarness.ingestion.ingestBytes).toHaveBeenCalledTimes(1);
    });
  });

  describe('Engine budget integration for fal segmentation & edit', () => {
    it('reserves and settles both segmentation and edit calls through EngineBudgetService with stable keys and stages', async () => {
      const { service, budget } = buildHarness();

      const outcome = await service.enrichCandidate({
        candidateId: 'cand-budget-ok',
        jobId: 'job-budget-1',
        intent: { ...INTENT, intruderSearchQuery: undefined },
      });

      expect(outcome.estimatedCostMicros).toBe(170_000);
      expect(budget!.reserve).toHaveBeenNthCalledWith(1, {
        reservationId: 'job-budget-1:cand-budget-ok:odd-piece:segmentation',
        jobId: 'job-budget-1',
        stage: 'media_segmentation',
        provider: 'fal',
        model: 'grounded-sam-2',
        expected: { images: 1 },
      });
      expect(budget!.settle).toHaveBeenNthCalledWith(1, {
        reservationId: 'job-budget-1:cand-budget-ok:odd-piece:segmentation',
        imageCount: 1,
      });
      expect(budget!.reserve).toHaveBeenNthCalledWith(2, {
        reservationId: 'job-budget-1:cand-budget-ok:odd-piece:edit',
        jobId: 'job-budget-1',
        stage: 'media_edit',
        provider: 'openrouter',
        model: 'gemini-2.5-flash-image',
        expected: { images: 1 },
      });
      expect(budget!.settle).toHaveBeenNthCalledWith(2, {
        reservationId: 'job-budget-1:cand-budget-ok:odd-piece:edit',
        imageCount: 1,
      });
      const modifiedSlot = outcome.mediaPlan.find(
        (s) => s.slotKey === 'modified-image',
      );
      expect(modifiedSlot?.provenance?.reservationId).toBe(
        'job-budget-1:cand-budget-ok:odd-piece:edit',
      );
    });

    it.each([
      ['batch' as const, 'BATCH_CAP_EXCEEDED'],
      ['monthly' as const, 'MONTHLY_BUDGET_EXCEEDED'],
    ])(
      'fails slot with %s cap code and makes no paid call when segmentation reservation is refused (%s)',
      async (scope, expectedCode) => {
        const reserve = jest.fn(async () => {
          throw new BudgetExceededError(scope, 20_000, 5_000);
        });
        const settle = jest.fn();
        const { service, segmentation, editing } = buildHarness(
          {},
          { budget: { reserve, settle } },
        );

        const outcome = await service.enrichCandidate({
          candidateId: `cand-cap-${scope}`,
          jobId: 'job-cap-1',
          intent: { ...INTENT, intruderSearchQuery: undefined },
        });

        expect(segmentation.segmentPart).not.toHaveBeenCalled();
        expect(editing.editImage).not.toHaveBeenCalled();
        expect(settle).not.toHaveBeenCalled();
        expect(outcome.estimatedCostMicros).toBe(0);
        const modifiedSlot = outcome.mediaPlan.find(
          (s) => s.slotKey === 'modified-image',
        );
        expect(modifiedSlot?.status).toBe('failed');
        expect(modifiedSlot?.failureReason).toBe(expectedCode);
        expect(modifiedSlot?.failureDetail).toContain('budget would be exceeded');
      },
    );

    it('fails slot with BATCH_CAP_EXCEEDED and skips edit call when edit reservation is refused after segmentation succeeded', async () => {
      const reserve = jest
        .fn()
        .mockResolvedValueOnce({ reservedMicros: 20_000 })
        .mockRejectedValueOnce(new BudgetExceededError('batch', 150_000, 10_000));
      const settle = jest.fn(async () => ({
        actualMicros: 20_000,
        usageSource: 'reported' as const,
        exceededReservation: false,
      }));
      const { service, segmentation, editing } = buildHarness(
        {},
        { budget: { reserve, settle } },
      );

      const outcome = await service.enrichCandidate({
        candidateId: 'cand-edit-cap',
        jobId: 'job-cap-2',
        intent: { ...INTENT, intruderSearchQuery: undefined },
      });

      expect(segmentation.segmentPart).toHaveBeenCalledTimes(1);
      expect(editing.editImage).not.toHaveBeenCalled();
      expect(settle).toHaveBeenCalledTimes(1);
      expect(settle).toHaveBeenCalledWith({
        reservationId: 'job-cap-2:cand-edit-cap:odd-piece:segmentation',
        imageCount: 1,
      });
      expect(outcome.estimatedCostMicros).toBe(20_000);
      const modifiedSlot = outcome.mediaPlan.find(
        (s) => s.slotKey === 'modified-image',
      );
      expect(modifiedSlot?.status).toBe('failed');
      expect(modifiedSlot?.failureReason).toBe('BATCH_CAP_EXCEEDED');
    });

    it('settles failed segmentation/edit calls conservatively with timedOut: true (charged) unless definitelyNotBilled is explicitly true', async () => {
      // 1. Standard fal segmentation failure -> charged (timedOut: true), edit never called
      const segFailHarness = buildHarness(
        {},
        {
          segmentation: {
            providerName: 'fal',
            modelName: 'grounded-sam-2',
            segmentPart: jest.fn(async () => {
              throw new MediaProviderError(
                'SEGMENTATION_TIMEOUT',
                'fal queue timed out',
              );
            }),
          },
        },
      );
      const segFailOut = await segFailHarness.service.enrichCandidate({
        candidateId: 'cand-seg-timeout',
        jobId: 'job-fail-1',
        intent: { ...INTENT, intruderSearchQuery: undefined },
      });
      // A timeout is retried once under its own reservation; both charged.
      expect(segFailHarness.budget!.settle).toHaveBeenCalledWith({
        reservationId: 'job-fail-1:cand-seg-timeout:odd-piece:segmentation',
        timedOut: true,
      });
      expect(segFailHarness.budget!.settle).toHaveBeenCalledWith({
        reservationId:
          'job-fail-1:cand-seg-timeout:odd-piece:segmentation:retry',
        timedOut: true,
      });
      expect(segFailHarness.segmentation.segmentPart).toHaveBeenCalledTimes(2);
      expect(segFailHarness.editing.editImage).not.toHaveBeenCalled();
      expect(segFailOut.estimatedCostMicros).toBe(40_000);
      expect(
        segFailOut.mediaPlan.find((s) => s.slotKey === 'modified-image')
          ?.failureReason,
      ).toBe('SEGMENTATION_TIMEOUT');

      // 2. Standard fal edit failure -> segmentation reported, edit charged (timedOut: true)
      const editFailHarness = buildHarness(
        {},
        {
          editing: {
            providerName: 'openrouter',
            modelName: 'gemini-2.5-flash-image',
            editImage: jest.fn(async () => {
              throw new MediaProviderError('IMAGE_EDIT_FAILED', 'fal failed');
            }),
          },
        },
      );
      const editFailOut = await editFailHarness.service.enrichCandidate({
        candidateId: 'cand-edit-timeout',
        jobId: 'job-fail-2',
        intent: { ...INTENT, intruderSearchQuery: undefined },
      });
      expect(editFailHarness.budget!.settle).toHaveBeenNthCalledWith(1, {
        reservationId: 'job-fail-2:cand-edit-timeout:odd-piece:segmentation',
        imageCount: 1,
      });
      expect(editFailHarness.budget!.settle).toHaveBeenNthCalledWith(2, {
        reservationId: 'job-fail-2:cand-edit-timeout:odd-piece:edit',
        timedOut: true,
      });
      expect(editFailOut.estimatedCostMicros).toBe(170_000);

      // 3. Explicitly unbilled rejection (definitelyNotBilled: true) -> providerRejected: true
      const rejectedErr = Object.assign(
        new MediaProviderError('IMAGE_EDIT_HTTP_ERROR', '400 invalid input'),
        { definitelyNotBilled: true },
      );
      const rejectedHarness = buildHarness(
        {},
        {
          editing: {
            providerName: 'openrouter',
            modelName: 'gemini-2.5-flash-image',
            editImage: jest.fn(async () => {
              throw rejectedErr;
            }),
          },
        },
      );
      const rejectedOut = await rejectedHarness.service.enrichCandidate({
        candidateId: 'cand-edit-rejected',
        jobId: 'job-fail-3',
        intent: { ...INTENT, intruderSearchQuery: undefined },
      });
      expect(rejectedHarness.budget!.settle).toHaveBeenNthCalledWith(2, {
        reservationId: 'job-fail-3:cand-edit-rejected:odd-piece:edit',
        providerRejected: true,
      });
      expect(rejectedOut.estimatedCostMicros).toBe(20_000);
    });
  });

  it('retries a provider 5xx on the edit once and succeeds on the second try', async () => {
    let calls = 0;
    const harness = buildHarness();
    const realEdit = harness.editing.editImage as jest.Mock;
    const succeed = realEdit.getMockImplementation()!;
    realEdit.mockImplementation(async (arg: unknown) => {
      calls += 1;
      if (calls === 1) {
        throw new MediaProviderError(
          'IMAGE_EDIT_HTTP_ERROR',
          'Image editing provider responded 503: busy',
        );
      }
      return succeed(arg);
    });

    const out = await harness.service.enrichCandidate({
      candidateId: 'cand-edit-retry',
      jobId: 'job-retry',
      intent: { ...INTENT, intruderSearchQuery: undefined },
    });

    expect(realEdit).toHaveBeenCalledTimes(2);
    expect(harness.budget!.settle).toHaveBeenCalledWith({
      reservationId: 'job-retry:cand-edit-retry:odd-piece:edit:retry',
      imageCount: 1,
    });
    expect(
      out.mediaPlan.find((s) => s.slotKey === 'modified-image')?.status,
    ).toBe('resolved');
  });

  it('clips a whole-front mask to the part box and edits a supported-shape crop', async () => {
    // The edit sees a zoomed, supported-ratio window around the part box.
    const widePng = makeSolidPng(100, 60, [40, 60, 80, 255]);
    const wholeFrontMask = makeRectMaskPng(100, 60, 5, 5, 95, 55);
    const editCalls: Array<{ originalImageBytes: Buffer; maskPngBytes: Buffer }> = [];
    const harness = buildHarness(
      {},
      {
        downloader: {
          fetchImage: jest.fn(async (url: string) => ({
            bytes: widePng,
            image: {
              mimetype: 'image/png' as const,
              extension: '.png' as const,
              width: 100,
              height: 60,
            },
            requestedUrl: url,
            finalUrl: url,
            redirects: [],
            contentType: 'image/png',
          })),
        } as unknown as ImageDownloadService,
        segmentation: {
          providerName: 'fal',
          modelName: 'grounded-sam-2',
          segmentPart: jest.fn(async () => ({
            maskPngBytes: wholeFrontMask,
            width: 100,
            height: 60,
            confidence: 0.9,
            provider: 'fal',
            model: 'grounded-sam-2',
          })),
        },
        editing: {
          providerName: 'openrouter',
          modelName: 'gemini-2.5-flash-image',
          editImage: jest.fn(async (arg) => {
            editCalls.push(arg);
            // The model returns a larger frame of the same 16:9 shape.
            return {
              imageBytes: makeSolidPng(160, 90, [220, 40, 30, 255]),
              mimetype: 'image/png',
              provider: 'openrouter',
              model: 'gemini-2.5-flash-image',
            };
          }),
        },
        visualCheck: {
          isAvailable: jest.fn(() => true),
          checkOddPieceOriginal: jest.fn(async () => ({
            ...PASSING_CHECK,
            oddPieceCheck: {
              ...PASSING_CHECK.oddPieceCheck!,
              partFrameShare: 0.05,
              partBoxes: [{ x: 0.6, y: 0.3, width: 0.2, height: 0.2 }],
            },
          })),
        },
      },
    );

    const out = await harness.service.enrichCandidate({
      candidateId: 'cand-crop',
      jobId: 'job-crop',
      intent: { ...INTENT, intruderSearchQuery: undefined },
    });

    const slot = out.mediaPlan.find((s) => s.slotKey === 'modified-image');
    expect(slot?.failureDetail ?? null).toBeNull();
    expect(slot?.status).toBe('resolved');
    expect(slot?.asset?.width).toBe(100);
    expect(slot?.asset?.height).toBe(60);

    const sent = await sharp(editCalls[0].originalImageBytes).metadata();
    expect(sent.width!).toBeLessThan(100);
    expect(sent.height!).toBeLessThan(60);
    const ratio = sent.width! / sent.height!;
    expect([4 / 3, 3 / 2, 16 / 9].some((r) => Math.abs(ratio - r) < 0.03)).toBe(true);
    const sentMask = await sharp(editCalls[0].maskPngBytes).metadata();
    expect(sentMask.width).toBe(sent.width);
    expect(sentMask.height).toBe(sent.height);

    // Only the box area (plus margin) changed; the rest of the front did not.
    const ingested = (harness.ingestion.ingestBytes as jest.Mock).mock
      .calls[1][0] as { bytes: Buffer };
    const { data, info } = await sharp(ingested.bytes)
      .raw()
      .toBuffer({ resolveWithObject: true });
    const red = (x: number, y: number) => data[(y * info.width + x) * info.channels];
    expect(red(70, 24)).toBeGreaterThan(150); // inside the box
    expect(red(20, 30)).toBeLessThan(80); // inside the old mask, outside the box
  });

  it('does not retry a 4xx edit rejection', async () => {
    const harness = buildHarness(
      {},
      {
        editing: {
          providerName: 'openrouter',
          modelName: 'gemini-2.5-flash-image',
          editImage: jest.fn(async () => {
            throw new MediaProviderError(
              'IMAGE_EDIT_HTTP_ERROR',
              'Image editing provider responded 422: bad input',
            );
          }),
        },
      },
    );
    await harness.service.enrichCandidate({
      candidateId: 'cand-edit-422',
      jobId: 'job-422',
      intent: { ...INTENT, intruderSearchQuery: undefined },
    });
    expect(harness.editing.editImage).toHaveBeenCalledTimes(1);
  });

  describe('vehicle-photo library first', () => {
    const makeLibraryEntry = (
      id: string,
      over: Partial<MediaLibraryEntryView> = {},
    ): MediaLibraryEntryView => ({
      id,
      name: `vehicle-photo:${id.padEnd(16, '0')}`,
      nameAr: null,
      aliases: [],
      kind: 'vehicle-photo',
      asset: {
        url: `/uploads/world-content/content-items/engine-${id.padEnd(64, 'a')}.png`,
        mimetype: 'image/png',
        width: 100,
        height: 80,
        sha256: id.padEnd(64, 'a'),
      },
      vehicle: {
        make: 'BMW',
        model: 'M4',
        generation: 'G82',
        yearFrom: 2021,
        yearTo: 2025,
        identityKey: 'bmw-m4-g82',
        view: 'exterior-front',
        visibleParts: ['front-grille', 'headlights-pair'],
        tagStatus: 'tagged',
        tagReason: 'Clear front three-quarter photo of BMW M4 G82.',
        taggedBy: 'vision',
        taggedAt: '2026-12-07T00:00:00.000Z',
      },
      createdByEmail: 'owner@akwaan.test',
      createdAt: '2026-12-07T00:00:00.000Z',
      ...over,
    });

    it('uses a matching library photo before Commons, reads bytes from storage directly, and records library provenance', async () => {
      const libEntry = makeLibraryEntry('lib1');
      const library = {
        findVehiclePhotos: jest.fn(async (q: { targetVehicleIdentity: string }) =>
          q.targetVehicleIdentity === INTENT.targetVehicleIdentity ? [libEntry] : [],
        ),
      };
      const readStoredBytes = jest.fn(async () => ({
        bytes: originalPng,
        mimetype: 'image/png',
      }));

      const { service, discovery, downloader, visualCheck } = buildHarness(
        {},
        { library, readStoredBytes },
      );

      const outcome = await service.enrichCandidate({
        candidateId: 'cand-lib-1',
        jobId: 'job-lib-1',
        scopeKey: 'german-cars',
        intent: { ...INTENT, intruderSearchQuery: undefined },
      });

      expect(outcome.changed).toBe(true);
      expect(library.findVehiclePhotos).toHaveBeenCalledWith({
        targetVehicleIdentity: INTENT.targetVehicleIdentity,
        targetVehicleLabel: INTENT.targetVehicleLabel,
        viewType: INTENT.viewType,
        intruderPartIdentity: INTENT.intruderPartIdentity,
      });
      expect(readStoredBytes).toHaveBeenCalledWith(libEntry.asset.url);
      expect(visualCheck!.checkOddPieceOriginal).toHaveBeenCalledTimes(1);
      expect(discovery.discoverImages).not.toHaveBeenCalled();
      expect(downloader.fetchImage).not.toHaveBeenCalled();

      const originalSlot = outcome.mediaPlan.find(
        (s) => s.slotKey === 'original-image',
      );
      expect(originalSlot).toMatchObject({
        status: 'resolved',
        asset: libEntry.asset,
        provenance: {
          acquisition: 'upload',
          provider: 'library',
          libraryEntryId: 'lib1',
          sourceUrl: 'library://lib1',
        },
      });
      const modifiedSlot = outcome.mediaPlan.find(
        (s) => s.slotKey === 'modified-image',
      );
      expect(modifiedSlot?.status).toBe('resolved');

      const draftPayload = {
        variant: 'odd-piece' as const,
        version: 2 as const,
        difficulty: 'medium' as const,
        targetVehicleIdentity: INTENT.targetVehicleIdentity,
        targetVehicleLabel: INTENT.targetVehicleLabel,
        intruderVehicleIdentity: INTENT.intruderVehicleIdentity,
        intruderVehicleLabel: INTENT.intruderVehicleLabel,
        intruderPartIdentity: INTENT.intruderPartIdentity,
        intruderPartLabel: INTENT.intruderPartLabel,
        originalImage: outcome.draftSetPatch['draft.mechanicPayload.originalImage'],
        modifiedImage: outcome.draftSetPatch['draft.mechanicPayload.modifiedImage'],
        hotspot: outcome.draftSetPatch['draft.mechanicPayload.hotspot'],
      };
      expect(validateOddPieceHotspotPayload(draftPayload as never)).toEqual([]);
    });

    it('prefers library photos not yet used by recent candidates', async () => {
      const usedEntry = makeLibraryEntry('libused');
      const freshEntry = makeLibraryEntry('libfresh');
      const library = {
        findVehiclePhotos: jest.fn(async () => [usedEntry, freshEntry]),
      };
      const queryChain = {
        select: () => queryChain,
        sort: () => queryChain,
        limit: () => queryChain,
        lean: () => queryChain,
        exec: async () => [
          {
            mediaPlan: [{ asset: { url: usedEntry.asset.url } }],
          },
        ],
      };
      const candidatesModel = {
        find: jest.fn(() => queryChain),
      };

      const { service, discovery } = buildHarness(
        {},
        { library, candidatesModel },
      );

      const outcome = await service.enrichCandidate({
        candidateId: 'cand-lib-2',
        jobId: 'job-lib-2',
        scopeKey: 'german-cars',
        intent: { ...INTENT, intruderSearchQuery: undefined },
      });

      const originalSlot = outcome.mediaPlan.find(
        (s) => s.slotKey === 'original-image',
      );
      expect(originalSlot?.provenance?.libraryEntryId).toBe('libfresh');
      expect(discovery.discoverImages).not.toHaveBeenCalled();
    });

    it('falls back to Commons discovery when library photos fail vision check and counts library checks toward the 10-check cap', async () => {
      const libA = makeLibraryEntry('liba');
      const libB = makeLibraryEntry('libb');
      const library = {
        findVehiclePhotos: jest.fn(async (q: { targetVehicleIdentity: string }) =>
          q.targetVehicleIdentity === INTENT.targetVehicleIdentity ? [libA, libB] : [],
        ),
      };
      const checkOddPieceOriginal = jest
        .fn()
        .mockResolvedValueOnce({
          status: 'off-subject',
          evidence: 'wrong generation',
        })
        .mockResolvedValueOnce({
          status: 'off-subject',
          evidence: 'part too small',
        })
        .mockResolvedValueOnce(PASSING_CHECK);

      const { service, discovery, downloader } = buildHarness(
        {},
        {
          library,
          visualCheck: {
            isAvailable: jest.fn(() => true),
            checkOddPieceOriginal,
          },
        },
      );

      const outcome = await service.enrichCandidate({
        candidateId: 'cand-fallback-1',
        jobId: 'job-fallback-1',
        scopeKey: 'german-cars',
        intent: { ...INTENT, intruderSearchQuery: undefined },
      });

      expect(checkOddPieceOriginal).toHaveBeenCalledTimes(3);
      expect(discovery.discoverImages).toHaveBeenCalled();
      expect(downloader.fetchImage).toHaveBeenCalled();
      const originalSlot = outcome.mediaPlan.find(
        (s) => s.slotKey === 'original-image',
      );
      expect(originalSlot?.provenance?.provider).toBe('wikimedia-commons');

      // Cap check: 10 library photos all failing exhausts the 10-check cap so Commons is not called
      const tenEntries = Array.from({ length: 10 }, (_, idx) =>
        makeLibraryEntry(`lib${idx}`),
      );
      const tenLibrary = {
        findVehiclePhotos: jest.fn(async () => tenEntries),
      };
      const rejectAll = jest.fn(async () => ({
        status: 'off-subject' as const,
        evidence: 'wrong generation',
      }));
      const capped = buildHarness(
        {},
        {
          library: tenLibrary,
          visualCheck: {
            isAvailable: jest.fn(() => true),
            checkOddPieceOriginal: rejectAll,
          },
        },
      );
      const cappedOutcome = await capped.service.enrichCandidate({
        candidateId: 'cand-cap-1',
        jobId: 'job-cap-1',
        scopeKey: 'german-cars',
        intent: { ...INTENT, intruderSearchQuery: undefined },
      });
      expect(rejectAll).toHaveBeenCalledTimes(10);
      expect(capped.discovery.discoverImages).not.toHaveBeenCalled();
      expect(
        cappedOutcome.mediaPlan.find((s) => s.slotKey === 'original-image'),
      ).toMatchObject({
        status: 'failed',
        failureReason: 'ODD_PIECE_NO_MATCHING_PHOTO',
      });
    });
  });

  describe('donor part reference', () => {
    const makeStripedPng = (width: number, height: number): Buffer => {
      const data = new Uint8Array(width * height * 4);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const v = x % 4 < 2 ? 20 : 235;
          const idx = (y * width + x) * 4;
          data[idx] = v;
          data[idx + 1] = v;
          data[idx + 2] = v;
          data[idx + 3] = 255;
        }
      }
      return encodePng({ width, height, data } as RgbaImage);
    };
    const donorPng = makeStripedPng(200, 160);
    const PART_BOX = { x: 0.25, y: 0.25, width: 0.5, height: 0.5 };
    const BADGE_BOX = { x: 0.45, y: 0.45, width: 0.1, height: 0.1 };
    const donorEntry = (): MediaLibraryEntryView => ({
      id: 'donor1',
      name: 'vehicle-photo:donor1000000000000',
      nameAr: null,
      aliases: [],
      kind: 'vehicle-photo',
      asset: {
        url: '/uploads/world-content/content-items/engine-donor1.png',
        mimetype: 'image/png',
        width: 200,
        height: 160,
        sha256: 'd'.repeat(64),
      },
      vehicle: {
        make: 'Mercedes-AMG',
        model: 'C63',
        generation: 'W205',
        yearFrom: 2019,
        yearTo: 2021,
        identityKey: INTENT.intruderVehicleIdentity,
        view: 'exterior-front',
        visibleParts: ['front-grille'],
        tagStatus: 'tagged',
        tagReason: 'Front of a C63.',
        taggedBy: 'vision',
        taggedAt: '2026-12-08T00:00:00.000Z',
      },
      createdByEmail: 'owner@akwaan.test',
      createdAt: '2026-12-08T00:00:00.000Z',
    });
    const donorHarness = (donorCheck: MediaVisualCheck) => {
      const library = {
        findVehiclePhotos: jest.fn(async (q: { targetVehicleIdentity: string }) =>
          q.targetVehicleIdentity === INTENT.intruderVehicleIdentity
            ? [donorEntry()]
            : [],
        ),
      };
      const readStoredBytes = jest.fn(async (url: string) => ({
        bytes: url.includes('donor1') ? donorPng : makeSolidPng(100, 80, [40, 60, 80, 255]),
        mimetype: 'image/png',
      }));
      const checkOddPieceOriginal = jest.fn(
        async (q: { reservationKey: string }) =>
          q.reservationKey.includes(':donor-part:') ? donorCheck : PASSING_CHECK,
      );
      return {
        checkOddPieceOriginal,
        ...buildHarness(
          {},
          {
            library,
            readStoredBytes,
            visualCheck: { isAvailable: jest.fn(() => true), checkOddPieceOriginal },
          },
        ),
      };
    };

    it('sends a crop of the donor part from the library as the edit reference', async () => {
      const { service, editing, discovery, checkOddPieceOriginal } = donorHarness({
        ...PASSING_CHECK,
        oddPieceCheck: {
          ...PASSING_CHECK.oddPieceCheck!,
          partBoxes: [PART_BOX],
          badgeBoxes: [BADGE_BOX],
        },
      });

      const outcome = await service.enrichCandidate({
        candidateId: 'cand-donor-1',
        jobId: 'job-donor-1',
        scopeKey: 'german-cars',
        intent: INTENT,
      });

      expect(outcome.changed).toBe(true);
      expect(checkOddPieceOriginal).toHaveBeenCalledWith(
        expect.objectContaining({
          reservationKey: 'cand-donor-1:donor-part:lib:donor1',
          targetVehicleIdentity: INTENT.intruderVehicleIdentity,
        }),
      );
      const [editCall] = (editing.editImage as jest.Mock).mock.calls[0] as [
        { referenceImageBytes: Buffer; referenceMimetype: string },
      ];
      expect(editCall.referenceMimetype).toBe('image/png');
      const meta = await sharp(editCall.referenceImageBytes).metadata();
      // 50% of the donor photo plus an 8% margin on each side.
      expect(meta.width).toBe(116);
      expect(meta.height).toBe(94);
      // The library crop replaces the web reference search.
      expect(discovery.discoverImages).not.toHaveBeenCalledWith(
        expect.objectContaining({ query: INTENT.intruderSearchQuery }),
      );
    });

    it('falls back to the web reference when no donor photo shows the part', async () => {
      const { service, editing, discovery } = donorHarness({
        ...PASSING_CHECK,
        oddPieceCheck: { ...PASSING_CHECK.oddPieceCheck!, partBoxes: [] },
      });

      await service.enrichCandidate({
        candidateId: 'cand-donor-2',
        jobId: 'job-donor-2',
        scopeKey: 'german-cars',
        intent: INTENT,
      });

      expect(discovery.discoverImages).toHaveBeenCalledWith(
        expect.objectContaining({ query: INTENT.intruderSearchQuery }),
      );
      const [editCall] = (editing.editImage as jest.Mock).mock.calls[0] as [
        { referenceImageBytes: Buffer },
      ];
      const meta = await sharp(editCall.referenceImageBytes).metadata();
      expect(meta.width).toBe(100);
    });

    it('blurs the donor badge inside the crop', async () => {
      const stdDevAtBadge = async (crop: Buffer) => {
        // The badge sits at the centre of the crop.
        const { data } = await sharp(crop)
          .extract({ left: 52, top: 41, width: 12, height: 10 })
          .greyscale()
          .raw()
          .toBuffer({ resolveWithObject: true });
        const values = [...data];
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        return Math.sqrt(
          values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length,
        );
      };
      const plain = await cropDonorPart(donorPng, [PART_BOX], []);
      const blurred = await cropDonorPart(donorPng, [PART_BOX], [BADGE_BOX]);
      expect(await stdDevAtBadge(plain!)).toBeGreaterThan(80);
      expect(await stdDevAtBadge(blurred!)).toBeLessThan(20);
    });

    it('keeps only the largest instance of the part', async () => {
      const crop = await cropDonorPart(
        donorPng,
        [
          { x: 0.05, y: 0.3, width: 0.3, height: 0.3 },
          { x: 0.6, y: 0.3, width: 0.35, height: 0.3 },
        ],
        [],
      );
      const meta = await sharp(crop!).metadata();
      expect(meta.width).toBeLessThan(90);
    });
  });
});
