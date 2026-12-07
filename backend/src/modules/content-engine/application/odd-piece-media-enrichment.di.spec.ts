import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { ImageDownloadService } from '../../ai-agent/infrastructure/assets/image-download.service';
import { BudgetExceededError } from '../domain/content-engine.constants';
import {
  ENGINE_IMAGE_EDITING_PROVIDER,
  ENGINE_IMAGE_SEGMENTATION_PROVIDER,
  ENGINE_MEDIA_DISCOVERY_PROVIDER,
} from '../domain/media-acquisition.ports';
import { EnginePricingService } from '../domain/engine-pricing.service';
import { EngineImageIngestionService } from '../infrastructure/engine-image-ingestion.service';
import { EngineBudgetService } from './engine-budget.service';
import { MediaLibraryService } from './media-library.service';
import { MediaVisualCheckService } from './media-visual-check.service';
import { OddPieceMediaEnrichmentService } from './odd-piece-media-enrichment.service';

/**
 * The service is built by Nest in production, never with `new`. On staging
 * (2026-12-06) the switches were on and yet every odd-piece candidate kept
 * its planned slots: the constructor's `ConfigService | undefined` type was
 * emitted as `Object`, so Nest injected nothing, the flags read as off, and
 * enrichment returned "unchanged" without a word. The unit spec passes the
 * config by hand, so only a Nest-built instance shows this.
 */
describe('OddPieceMediaEnrichmentService (Nest injection)', () => {
  it('receives the ConfigService, so the enrichment switches are read', async () => {
    const config = new ConfigService({
      CONTENT_ENGINE_ENABLED: 'true',
      ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
    });
    const moduleRef = await Test.createTestingModule({
      providers: [
        OddPieceMediaEnrichmentService,
        { provide: ConfigService, useValue: config },
        { provide: EngineImageIngestionService, useValue: {} },
        { provide: ImageDownloadService, useValue: {} },
        { provide: EnginePricingService, useValue: {} },
      ],
    }).compile();
    const service = moduleRef.get(OddPieceMediaEnrichmentService);

    const outcome = await service.enrichCandidate({
      candidateId: 'c1',
      jobId: 'j1',
      scopeKey: 'american-cars',
      mediaPlan: [],
      mediaReviewRevision: 0,
      intent: {
        targetSearchQuery: 'Ford Mustang S550 side view',
      } as never,
    });

    expect(outcome.warnings).not.toContain('MEDIA_ENRICHMENT_DISABLED');
    // No discovery provider is bound here, so the original slot fails with
    // a reason a reviewer can act on instead of staying silently "planned".
    expect(outcome.changed).toBe(true);
    expect(
      outcome.mediaPlan.find((s) => s.slotKey === 'original-image'),
    ).toMatchObject({
      status: 'failed',
      failureReason: 'MEDIA_RETRIEVAL_NOT_CONFIGURED',
    });
  });

  it('receives MediaVisualCheckService through Nest DI via explicit token', async () => {
    const config = new ConfigService({
      CONTENT_ENGINE_ENABLED: 'true',
      ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
    });
    const isAvailable = jest.fn(() => true);
    const discoverImages = jest.fn(async () => []);
    const moduleRef = await Test.createTestingModule({
      providers: [
        OddPieceMediaEnrichmentService,
        { provide: ConfigService, useValue: config },
        { provide: EngineImageIngestionService, useValue: {} },
        { provide: ImageDownloadService, useValue: {} },
        { provide: EnginePricingService, useValue: {} },
        {
          provide: ENGINE_MEDIA_DISCOVERY_PROVIDER,
          useValue: { providerName: 'wikimedia-commons', discoverImages },
        },
        {
          provide: MediaVisualCheckService,
          useValue: { isAvailable, checkOddPieceOriginal: jest.fn() },
        },
      ],
    }).compile();
    const service = moduleRef.get(OddPieceMediaEnrichmentService);

    const outcome = await service.enrichCandidate({
      candidateId: 'c2',
      jobId: 'j1',
      scopeKey: 'american-cars',
      mediaPlan: [],
      mediaReviewRevision: 0,
      intent: {
        targetSearchQuery: 'Ford Mustang S550 side view',
        targetVehicleIdentity: 'ford-mustang-s550-2015',
        viewType: 'exterior-side',
      } as never,
    });

    expect(isAvailable).toHaveBeenCalled();
    expect(discoverImages).toHaveBeenCalled();
    expect(
      outcome.mediaPlan.find((s) => s.slotKey === 'original-image'),
    ).toMatchObject({
      status: 'failed',
      failureReason: 'MEDIA_DISCOVERY_NO_CANDIDATES',
    });
  });

  it('receives EngineBudgetService through Nest DI via explicit token and enforces budget before paid calls', async () => {
    const config = new ConfigService({
      CONTENT_ENGINE_ENABLED: 'true',
      ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
      ENGINE_IMAGE_SEGMENTATION_ENABLED: 'true',
      ENGINE_IMAGE_EDITING_ENABLED: 'true',
      ENGINE_MODEL_PRICING: JSON.stringify({
        'fal/grounded-sam-2': { perImageMicros: 20_000 },
        'fal/fal-ai/nano-banana/edit': { perImageMicros: 150_000 },
      }),
    });
    const reserve = jest.fn(async () => {
      throw new BudgetExceededError('batch', 20_000, 0);
    });
    const segmentPart = jest.fn();
    const editImage = jest.fn();

    const moduleRef = await Test.createTestingModule({
      providers: [
        OddPieceMediaEnrichmentService,
        { provide: ConfigService, useValue: config },
        { provide: EngineImageIngestionService, useValue: {} },
        { provide: ImageDownloadService, useValue: {} },
        { provide: EnginePricingService, useValue: new EnginePricingService(config) },
        {
          provide: ENGINE_IMAGE_SEGMENTATION_PROVIDER,
          useValue: {
            providerName: 'fal',
            modelName: 'grounded-sam-2',
            segmentPart,
          },
        },
        {
          provide: ENGINE_IMAGE_EDITING_PROVIDER,
          useValue: {
            providerName: 'fal',
            modelName: 'fal-ai/nano-banana/edit',
            editImage,
          },
        },
        {
          provide: EngineBudgetService,
          useValue: { reserve, settle: jest.fn() },
        },
      ],
    }).compile();
    const service = moduleRef.get(OddPieceMediaEnrichmentService);

    const outcome = await service.enrichCandidate({
      candidateId: 'c3',
      jobId: 'j1',
      scopeKey: 'american-cars',
      mediaPlan: [
        {
          slotKey: 'original-image',
          purpose: 'gameplay',
          required: true,
          status: 'resolved',
          asset: {
            url: '/uploads/world-content/content-items/orig.jpg',
            width: 100,
            height: 80,
          },
        },
      ],
      mediaReviewRevision: 1,
      existingOriginalBytes: Buffer.from([1, 2, 3]),
      existingOriginalMimetype: 'image/jpeg',
      intent: {
        targetSearchQuery: 'Ford Mustang',
        segmentationPrompt: 'front grille',
        editInstruction: 'Swap grille',
        intruderPartIdentity: 'front-grille',
      } as never,
    });

    expect(reserve).toHaveBeenCalledWith(
      expect.objectContaining({
        reservationId: 'j1:c3:odd-piece:segmentation',
        jobId: 'j1',
        stage: 'media_segmentation',
        provider: 'fal',
        model: 'grounded-sam-2',
        expected: { images: 1 },
      }),
    );
    expect(segmentPart).not.toHaveBeenCalled();
    expect(editImage).not.toHaveBeenCalled();
    expect(
      outcome.mediaPlan.find((s) => s.slotKey === 'modified-image'),
    ).toMatchObject({
      status: 'failed',
      failureReason: 'BATCH_CAP_EXCEEDED',
    });
  });

  it('receives MediaLibraryService through Nest DI via explicit token and queries it before Commons', async () => {
    const config = new ConfigService({
      CONTENT_ENGINE_ENABLED: 'true',
      ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
    });
    const findVehiclePhotos = jest.fn(async () => []);
    const discoverImages = jest.fn(async () => []);
    const moduleRef = await Test.createTestingModule({
      providers: [
        OddPieceMediaEnrichmentService,
        { provide: ConfigService, useValue: config },
        { provide: EngineImageIngestionService, useValue: {} },
        { provide: ImageDownloadService, useValue: {} },
        { provide: EnginePricingService, useValue: {} },
        {
          provide: ENGINE_MEDIA_DISCOVERY_PROVIDER,
          useValue: { providerName: 'wikimedia-commons', discoverImages },
        },
        {
          provide: MediaVisualCheckService,
          useValue: { isAvailable: () => true, checkOddPieceOriginal: jest.fn() },
        },
        {
          provide: MediaLibraryService,
          useValue: { findVehiclePhotos },
        },
      ],
    }).compile();
    const service = moduleRef.get(OddPieceMediaEnrichmentService);

    await service.enrichCandidate({
      candidateId: 'c4',
      jobId: 'j1',
      scopeKey: 'american-cars',
      mediaPlan: [],
      mediaReviewRevision: 0,
      intent: {
        targetSearchQuery: 'Ford Mustang S550 front view',
        targetVehicleIdentity: 'ford-mustang-s550-2015',
        targetVehicleLabel: 'Ford Mustang S550',
        viewType: 'exterior-front',
        intruderPartIdentity: 'front-grille',
      } as never,
    });

    expect(findVehiclePhotos).toHaveBeenCalledWith({
      targetVehicleIdentity: 'ford-mustang-s550-2015',
      targetVehicleLabel: 'Ford Mustang S550',
      viewType: 'exterior-front',
      intruderPartIdentity: 'front-grille',
    });
    expect(discoverImages).toHaveBeenCalled();
  });
});
