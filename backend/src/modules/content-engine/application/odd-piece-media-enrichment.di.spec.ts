import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { ImageDownloadService } from '../../ai-agent/infrastructure/assets/image-download.service';
import { ENGINE_MEDIA_DISCOVERY_PROVIDER } from '../domain/media-acquisition.ports';
import { EnginePricingService } from '../domain/engine-pricing.service';
import { EngineImageIngestionService } from '../infrastructure/engine-image-ingestion.service';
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
});
