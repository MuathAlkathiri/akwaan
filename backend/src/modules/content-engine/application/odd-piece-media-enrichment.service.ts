import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import {
  oddPieceDiscoveryQueries,
  prioritizeOddPieceDiscoveryCandidates,
} from '../domain/odd-piece-discovery-queries';
import { ConfigService } from '@nestjs/config';
import { inspectImageBytes } from '../../../infrastructure/media/image-bytes.inspector';
import { ImageDownloadService } from '../../ai-agent/infrastructure/assets/image-download.service';
import {
  CandidateMediaSlot,
  MediaVisualCheck,
  replaceMediaSlotAsset,
} from '../domain/candidate-media-plan';
import { resolveEngineMediaFlags } from '../domain/engine-media-flags';
import { EnginePricingService } from '../domain/engine-pricing.service';
import {
  ENGINE_IMAGE_EDITING_PROVIDER,
  ENGINE_IMAGE_SEGMENTATION_PROVIDER,
  ENGINE_MEDIA_DISCOVERY_PROVIDER,
  ImageEditingProvider,
  ImageSegmentationProvider,
  MediaDiscoveryCandidate,
  MediaDiscoveryProvider,
  MediaProviderError,
  OddPieceMediaIntent,
  sanitizeProviderErrorText,
} from '../domain/media-acquisition.ports';
import { MediaVisualCheckService } from './media-visual-check.service';
import {
  MEDIA_REQUIREMENTS,
  MediaSlotRequirement,
  resolveMediaRequirements,
} from '../domain/media-requirements';
import {
  extractNormalizedPolygonFromMask,
  validateOddPiecePostEdit,
} from '../domain/odd-piece-mask-geometry';
import {
  buildOddPieceHotspotImage,
  buildOddPieceV2SlotDraftPatch,
} from '../domain/odd-piece-v2-draft.builder';
import {
  compositeMaskedEditRgba,
  decodeMaskPng,
  decodePng,
  encodePng,
  RgbaImage,
} from '../domain/pixel-lock-compositor';
import {
  ENGINE_IMAGE_MAX_BYTES,
  EngineImageIngestionService,
} from '../infrastructure/engine-image-ingestion.service';
import { ODD_PIECE_SLUG } from '../../world-content/domain/world-content.constants';

export interface OddPieceEnrichmentInput {
  candidateId: string;
  jobId: string;
  scopeKey?: string | null;
  mediaPlan?: readonly CandidateMediaSlot[] | null;
  mediaReviewRevision?: number | null;
  intent: OddPieceMediaIntent;
  /** Optional raw bytes of an already-settled original image (e.g. from local storage). */
  existingOriginalBytes?: Buffer;
  existingOriginalMimetype?: string;
}

export interface OddPieceEnrichmentOutcome {
  changed: boolean;
  mediaPlan: CandidateMediaSlot[];
  draftSetPatch: Record<string, unknown>;
  estimatedCostMicros: number;
  warnings: string[];
}

const isSettled = (slot: CandidateMediaSlot | undefined): boolean =>
  Boolean(
    slot &&
      (slot.status === 'resolved' ||
        slot.asset?.url?.trim() ||
        slot.review ||
        slot.rightsAcknowledgement),
  );

const MAX_ODD_PIECE_DISCOVERY_CANDIDATES = 16;
const MAX_ODD_PIECE_VISION_CHECKS = 10;

const isPngBytes = (buf: Buffer): boolean =>
  buf.length >= 8 &&
  buf[0] === 0x89 &&
  buf[1] === 0x50 &&
  buf[2] === 0x4e &&
  buf[3] === 0x47;

/**
 * End-to-end cloud media enrichment pipeline for Cars Odd Piece V2
 * (Single-Image Hotspot, roadmap §16.7 & §30.22).
 *
 * Pipeline:
 * 1. Resolve flags fail-closed (enrichment, segmentation, editing).
 * 2. Discover & ingest authentic `original-image` (unless human-settled).
 * 3. Optionally fetch intruder reference image bytes (SSRF-guarded).
 * 4. Verify per-image pricing fail-closed before any paid segmentation/edit call.
 * 5. Segment target part -> extract & validate normalized hotspot polygon BEFORE
 *    paying for image editing (saves budget on bad masks).
 * 6. Cloud reference-guided localized edit -> deterministic pixel-lock composite
 *    (when PNG/RGBA) -> Post-Edit QA -> ingest `modified-image`.
 * 7. Emit canonical `mediaPlan` + complete V2 `draftSetPatch` (`originalImage`,
 *    `modifiedImage`, `hotspot`) ready for `validateOddPieceHotspotPayload`.
 */
@Injectable()
export class OddPieceMediaEnrichmentService {
  private readonly logger = new Logger(OddPieceMediaEnrichmentService.name);

  constructor(
    // The token is named: `ConfigService | undefined` is emitted as `Object`,
    // so without it Nest injected nothing and every switch read as off.
    @Optional()
    @Inject(ConfigService)
    private readonly config: ConfigService | undefined,
    private readonly ingestion: EngineImageIngestionService,
    private readonly downloader: ImageDownloadService,
    private readonly pricing: EnginePricingService,
    @Optional()
    @Inject(ENGINE_MEDIA_DISCOVERY_PROVIDER)
    private readonly discovery?: MediaDiscoveryProvider,
    @Optional()
    @Inject(ENGINE_IMAGE_SEGMENTATION_PROVIDER)
    private readonly segmentation?: ImageSegmentationProvider,
    @Optional()
    @Inject(ENGINE_IMAGE_EDITING_PROVIDER)
    private readonly editing?: ImageEditingProvider,
    @Optional()
    @Inject(MediaVisualCheckService)
    private readonly visualCheck?: MediaVisualCheckService,
  ) {}

  async enrichCandidate(
    input: OddPieceEnrichmentInput,
  ): Promise<OddPieceEnrichmentOutcome> {
    const flags = resolveEngineMediaFlags(this.config);
    const requirements = resolveMediaRequirements(
      { mechanicKey: ODD_PIECE_SLUG, scopeKey: input.scopeKey },
      MEDIA_REQUIREMENTS,
    );
    const originalReq = requirements.find(
      (r) => r.slotKey === 'original-image',
    );
    const modifiedReq = requirements.find(
      (r) => r.slotKey === 'modified-image',
    );
    if (!originalReq || !modifiedReq) {
      return {
        changed: false,
        mediaPlan: [...(input.mediaPlan ?? [])],
        draftSetPatch: {},
        estimatedCostMicros: 0,
        warnings: ['ODD_PIECE_MEDIA_REQUIREMENTS_MISSING'],
      };
    }

    let currentPlan: CandidateMediaSlot[] = (input.mediaPlan ?? []).map(
      (slot) => ({ ...slot }),
    );
    let mediaReviewRevision = input.mediaReviewRevision ?? 0;
    const draftSetPatch: Record<string, unknown> = {};
    const warnings: string[] = [];
    let estimatedCostMicros = 0;
    let changed = false;

    const failSlot = (
      req: MediaSlotRequirement,
      reason: string,
      detail?: string | null,
    ): void => {
      const sanitizedDetail = sanitizeProviderErrorText(detail, {
        maxLen: 300,
      });
      const idx = currentPlan.findIndex((s) => s.slotKey === req.slotKey);
      const nextSlot: CandidateMediaSlot = {
        slotKey: req.slotKey,
        purpose: req.purpose,
        required: req.required,
        status: 'failed',
        failureReason: reason,
        ...(sanitizedDetail ? { failureDetail: sanitizedDetail } : {}),
      };
      if (idx >= 0) currentPlan[idx] = nextSlot;
      else currentPlan.push(nextSlot);
      changed = true;
      this.logger.warn({
        event: 'engine_odd_piece_slot_failed',
        jobId: input.jobId,
        candidateId: input.candidateId,
        slotKey: req.slotKey,
        code: reason,
        ...(sanitizedDetail ? { detail: sanitizedDetail } : {}),
      });
    };

    if (!flags.enrichment) {
      return {
        changed: false,
        mediaPlan: currentPlan,
        draftSetPatch: {},
        estimatedCostMicros: 0,
        warnings: ['MEDIA_ENRICHMENT_DISABLED'],
      };
    }

    // ------------------------------------------------------------------
    // Step 1: Original Image Discovery + Ingestion (never overwrite human)
    // ------------------------------------------------------------------
    let originalSlot = currentPlan.find((s) => s.slotKey === 'original-image');
    let originalBytes: Buffer | undefined = input.existingOriginalBytes;
    let originalMimetype: string | undefined = input.existingOriginalMimetype;
    let originalSourceUrl: string | undefined =
      originalSlot?.provenance?.sourceUrl;
    let originalWidth: number | undefined = originalSlot?.asset?.width;
    let originalHeight: number | undefined = originalSlot?.asset?.height;

    if (!isSettled(originalSlot)) {
      if (!this.discovery) {
        failSlot(originalReq, 'MEDIA_RETRIEVAL_NOT_CONFIGURED');
        return {
          changed,
          mediaPlan: currentPlan,
          draftSetPatch,
          estimatedCostMicros,
          warnings,
        };
      }

      if (!this.visualCheck || !this.visualCheck.isAvailable()) {
        failSlot(
          originalReq,
          'ODD_PIECE_PHOTO_CHECK_UNAVAILABLE',
          'Vision photo check is disabled or unavailable',
        );
        return {
          changed,
          mediaPlan: currentPlan,
          draftSetPatch,
          estimatedCostMicros,
          warnings,
        };
      }

      const discovered: MediaDiscoveryCandidate[] = [];
      const seenImageUrls = new Set<string>();
      try {
        // Collect candidates across all discovery queries, deduplicated by
        // imageUrl, up to 16 total so title filtering and vision checking have
        // enough candidates to find a matching photo.
        for (const query of oddPieceDiscoveryQueries(input.intent)) {
          if (discovered.length >= MAX_ODD_PIECE_DISCOVERY_CANDIDATES) break;
          const batch = await this.discovery.discoverImages({
            query,
            minWidth: 1024,
            minHeight: 600,
            limit: 8,
          });
          if (!Array.isArray(batch)) continue;
          for (const item of batch) {
            const url = item?.imageUrl?.trim();
            if (!url || seenImageUrls.has(url)) continue;
            seenImageUrls.add(url);
            discovered.push(item);
            if (discovered.length >= MAX_ODD_PIECE_DISCOVERY_CANDIDATES) break;
          }
        }
      } catch (err) {
        failSlot(
          originalReq,
          err instanceof MediaProviderError
            ? err.code
            : 'MEDIA_DISCOVERY_FAILED',
          err instanceof Error ? err.message : String(err),
        );
        return {
          changed,
          mediaPlan: currentPlan,
          draftSetPatch,
          estimatedCostMicros,
          warnings,
        };
      }

      if (discovered.length === 0) {
        failSlot(originalReq, 'MEDIA_DISCOVERY_NO_CANDIDATES');
        return {
          changed,
          mediaPlan: currentPlan,
          draftSetPatch,
          estimatedCostMicros,
          warnings,
        };
      }

      const candidates = prioritizeOddPieceDiscoveryCandidates(
        discovered,
        input.intent.viewType,
      );

      let chosen: MediaDiscoveryCandidate | undefined;
      let fetchedBytes: Buffer | undefined;
      let fetchedMimetype: string | undefined;
      let chosenVisualCheck: MediaVisualCheck | undefined;
      const rejectionReasons: string[] = [];
      let evaluatedRejectCount = 0;
      let uncheckedCount = 0;
      let downloadFailCount = 0;
      let visionChecksRun = 0;

      for (let idx = 0; idx < candidates.length; idx++) {
        if (visionChecksRun >= MAX_ODD_PIECE_VISION_CHECKS) break;
        const candidate = candidates[idx];
        let downloadedBytes: Buffer;
        let downloadedMimetype: string;
        try {
          const fetched = await this.downloader.fetchImage(candidate.imageUrl, {
            maxBytes: ENGINE_IMAGE_MAX_BYTES,
          });
          downloadedBytes = fetched.bytes;
          downloadedMimetype = fetched.image.mimetype;
        } catch (err) {
          downloadFailCount += 1;
          rejectionReasons.push(
            `download failed: ${sanitizeProviderErrorText(err instanceof Error ? err.message : String(err), { maxLen: 80 }) || 'error'}`,
          );
          continue;
        }

        visionChecksRun += 1;
        const verdict = await this.visualCheck.checkOddPieceOriginal({
          jobId: input.jobId,
          reservationKey: `${input.candidateId}:original-image:${idx}`,
          imageBytes: downloadedBytes,
          imageMimetype: downloadedMimetype,
          targetVehicleIdentity: input.intent.targetVehicleIdentity,
          targetVehicleLabel: input.intent.targetVehicleLabel,
          viewType: input.intent.viewType,
          intruderPartIdentity: input.intent.intruderPartIdentity,
          partDescription:
            input.intent.segmentationPrompt?.trim() ||
            input.intent.intruderPartIdentity.replace(/-/g, ' '),
        });

        if (verdict.status === 'clear') {
          chosen = candidate;
          fetchedBytes = downloadedBytes;
          fetchedMimetype = downloadedMimetype;
          chosenVisualCheck = verdict;
          break;
        }

        if (verdict.status === 'unchecked') {
          uncheckedCount += 1;
          rejectionReasons.push('photo check unavailable');
          continue;
        }

        evaluatedRejectCount += 1;
        rejectionReasons.push(verdict.evidence || verdict.status);
      }

      if (!chosen || !fetchedBytes || !fetchedMimetype || !chosenVisualCheck) {
        if (
          uncheckedCount > 0 &&
          evaluatedRejectCount === 0 &&
          downloadFailCount === 0
        ) {
          failSlot(
            originalReq,
            'ODD_PIECE_PHOTO_CHECK_UNAVAILABLE',
            'Vision photo check returned unchecked for all candidates',
          );
        } else {
          const uniqueReasons: string[] = [];
          for (const reason of rejectionReasons) {
            const clean = reason.trim();
            if (clean && !uniqueReasons.includes(clean)) {
              uniqueReasons.push(clean);
            }
          }
          failSlot(
            originalReq,
            'ODD_PIECE_NO_MATCHING_PHOTO',
            uniqueReasons.join('; ') ||
              (candidates.length === 0
                ? `Skipped all ${discovered.length} discovered photos due to wrong view in file title`
                : `Rejected all ${candidates.length} discovered photos`),
          );
        }
        return {
          changed,
          mediaPlan: currentPlan,
          draftSetPatch,
          estimatedCostMicros,
          warnings,
        };
      }

      const ingested = await this.ingestion.ingestBytes({
        bytes: fetchedBytes,
        acquisition: 'retrieve' as unknown as 'upload',
        provenance: {
          provider: chosen.provider,
          sourceUrl: chosen.sourcePageUrl,
          licenceNote: chosen.licence ?? undefined,
        },
      });
      if (ingested.status !== 'resolved') {
        failSlot(originalReq, ingested.failureReason);
        return {
          changed,
          mediaPlan: currentPlan,
          draftSetPatch,
          estimatedCostMicros,
          warnings,
        };
      }

      const nextState = replaceMediaSlotAsset(
        { mediaPlan: currentPlan, mediaReviewRevision },
        {
          requirement: originalReq,
          expectedMediaReviewRevision: mediaReviewRevision,
          asset: ingested.asset,
          provenance: {
            ...ingested.provenance,
            acquisition: 'retrieve',
            sourceUrl: chosen.sourcePageUrl,
          },
          rights: ingested.rights,
          visualCheck: chosenVisualCheck,
        },
      );
      currentPlan = nextState.mediaPlan;
      mediaReviewRevision = nextState.mediaReviewRevision;
      originalSlot = currentPlan.find((s) => s.slotKey === 'original-image');
      originalBytes = fetchedBytes;
      originalMimetype = fetchedMimetype;
      originalSourceUrl = chosen.sourcePageUrl;
      originalWidth = ingested.asset.width;
      originalHeight = ingested.asset.height;

      const originalV2Image = buildOddPieceHotspotImage({
        url: ingested.asset.url,
        width: ingested.asset.width,
        height: ingested.asset.height,
        assetOrigin: 'authentic',
        sourceUrl: chosen.sourcePageUrl,
        licenceNote: chosen.licence ?? undefined,
      });
      Object.assign(
        draftSetPatch,
        buildOddPieceV2SlotDraftPatch('original-image', originalV2Image),
      );
      changed = true;
    }

    // ------------------------------------------------------------------
    // Step 2: Modified Image (Segmentation -> Polygon -> Edit -> Pixel-Lock)
    // ------------------------------------------------------------------
    const modifiedSlot = currentPlan.find(
      (s) => s.slotKey === 'modified-image',
    );
    if (isSettled(modifiedSlot)) {
      return {
        changed,
        mediaPlan: currentPlan,
        draftSetPatch,
        estimatedCostMicros,
        warnings,
      };
    }

    if (!flags.imageSegmentation || !flags.imageEditing) {
      failSlot(modifiedReq, 'MEDIA_EDITING_DISABLED');
      return {
        changed,
        mediaPlan: currentPlan,
        draftSetPatch,
        estimatedCostMicros,
        warnings,
      };
    }

    if (!this.segmentation || !this.editing) {
      failSlot(modifiedReq, 'MEDIA_EDITING_NOT_CONFIGURED');
      return {
        changed,
        mediaPlan: currentPlan,
        draftSetPatch,
        estimatedCostMicros,
        warnings,
      };
    }

    if (!originalBytes || !originalMimetype || !originalWidth || !originalHeight) {
      failSlot(modifiedReq, 'ORIGINAL_IMAGE_BYTES_UNAVAILABLE');
      return {
        changed,
        mediaPlan: currentPlan,
        draftSetPatch,
        estimatedCostMicros,
        warnings,
      };
    }

    // Fail-closed pricing check BEFORE any paid segmentation/edit API call.
    let segCostMicros: number;
    let editCostMicros: number;
    try {
      segCostMicros = this.pricing.imageCostMicros(
        this.segmentation.providerName,
        this.segmentation.modelName,
        1,
      );
      editCostMicros = this.pricing.imageCostMicros(
        this.editing.providerName,
        this.editing.modelName,
        1,
      );
    } catch {
      failSlot(modifiedReq, 'MEDIA_PRICING_UNAVAILABLE');
      return {
        changed,
        mediaPlan: currentPlan,
        draftSetPatch,
        estimatedCostMicros,
        warnings,
      };
    }

    // Optional: fetch intruder reference image bytes (best-effort, SSRF-guarded).
    let referenceImageBytes: Buffer | undefined;
    let referenceMimetype: string | undefined;
    if (this.discovery && input.intent.intruderSearchQuery?.trim()) {
      try {
        const refs = await this.discovery.discoverImages({
          query: input.intent.intruderSearchQuery,
          minWidth: 640,
          minHeight: 400,
          limit: 3,
        });
        if (refs.length > 0) {
          const refFetched = await this.downloader.fetchImage(
            refs[0].imageUrl,
            { maxBytes: ENGINE_IMAGE_MAX_BYTES },
          );
          referenceImageBytes = refFetched.bytes;
          referenceMimetype = refFetched.image.mimetype;
        }
      } catch {
        warnings.push('INTRUDER_REFERENCE_FETCH_FAILED');
      }
    }

    // 2a. Part Segmentation
    let segResult: Awaited<
      ReturnType<ImageSegmentationProvider['segmentPart']>
    >;
    try {
      estimatedCostMicros += segCostMicros;
      segResult = await this.segmentation.segmentPart({
        imageBytes: originalBytes,
        imageMimetype: originalMimetype,
        partPrompt: input.intent.segmentationPrompt,
      });
    } catch (err) {
      failSlot(
        modifiedReq,
        err instanceof MediaProviderError ? err.code : 'SEGMENTATION_FAILED',
        err instanceof Error ? err.message : String(err),
      );
      return {
        changed,
        mediaPlan: currentPlan,
        draftSetPatch,
        estimatedCostMicros,
        warnings,
      };
    }

    // 2b. Decode Mask + Extract Normalized Hotspot Polygon BEFORE paying for edit
    let binaryMask: ReturnType<typeof decodeMaskPng>;
    try {
      binaryMask = decodeMaskPng(segResult.maskPngBytes);
    } catch {
      failSlot(modifiedReq, 'SEGMENTATION_MASK_DECODE_FAILED');
      return {
        changed,
        mediaPlan: currentPlan,
        draftSetPatch,
        estimatedCostMicros,
        warnings,
      };
    }

    const polygonResult = extractNormalizedPolygonFromMask(binaryMask);
    if (!polygonResult.ok) {
      failSlot(modifiedReq, polygonResult.code);
      return {
        changed,
        mediaPlan: currentPlan,
        draftSetPatch,
        estimatedCostMicros,
        warnings,
      };
    }

    // 2c. Cloud Localized Image Edit
    let editResult: Awaited<ReturnType<ImageEditingProvider['editImage']>>;
    try {
      estimatedCostMicros += editCostMicros;
      editResult = await this.editing.editImage({
        originalImageBytes: originalBytes,
        originalMimetype,
        maskPngBytes: segResult.maskPngBytes,
        referenceImageBytes,
        referenceMimetype,
        instruction: input.intent.editInstruction,
        editedRegion: input.intent.intruderPartIdentity,
      });
    } catch (err) {
      failSlot(
        modifiedReq,
        err instanceof MediaProviderError ? err.code : 'IMAGE_EDIT_FAILED',
        err instanceof Error ? err.message : String(err),
      );
      return {
        changed,
        mediaPlan: currentPlan,
        draftSetPatch,
        estimatedCostMicros,
        warnings,
      };
    }

    // 2d. Deterministic Pixel-Lock Compositing & Post-Edit QA (for PNG pairs)
    let finalModifiedBytes = editResult.imageBytes;
    if (isPngBytes(originalBytes) && isPngBytes(editResult.imageBytes)) {
      let origRgba: RgbaImage;
      let editedRgba: RgbaImage;
      try {
        origRgba = decodePng(originalBytes);
        editedRgba = decodePng(editResult.imageBytes);
      } catch {
        failSlot(modifiedReq, 'PIXEL_LOCK_DECODE_FAILED');
        return {
          changed,
          mediaPlan: currentPlan,
          draftSetPatch,
          estimatedCostMicros,
          warnings,
        };
      }

      const composited = compositeMaskedEditRgba(
        origRgba,
        editedRgba,
        binaryMask,
        { featherRadiusPx: 3 },
      );

      const qa = validateOddPiecePostEdit({
        original: origRgba,
        edited: composited,
        mask: binaryMask,
        polygon: polygonResult.polygon,
        tolerance: polygonResult.defaultTolerance,
        featherRadiusPx: 3,
      });
      if (!qa.passed) {
        failSlot(modifiedReq, qa.issues[0]?.code ?? 'POST_EDIT_QA_FAILED');
        return {
          changed,
          mediaPlan: currentPlan,
          draftSetPatch,
          estimatedCostMicros,
          warnings,
        };
      }
      finalModifiedBytes = encodePng(composited);
    } else {
      // Non-PNG pair: still enforce exact dimension parity fail-closed.
      try {
        const inspected = inspectImageBytes(finalModifiedBytes, {
          maxBytes: ENGINE_IMAGE_MAX_BYTES,
        });
        if (
          inspected.width !== originalWidth ||
          inspected.height !== originalHeight
        ) {
          failSlot(modifiedReq, 'ODD_PIECE_IMAGE_DIMENSIONS_MISMATCH');
          return {
            changed,
            mediaPlan: currentPlan,
            draftSetPatch,
            estimatedCostMicros,
            warnings,
          };
        }
      } catch {
        failSlot(modifiedReq, 'MODIFIED_IMAGE_INSPECTION_FAILED');
        return {
          changed,
          mediaPlan: currentPlan,
          draftSetPatch,
          estimatedCostMicros,
          warnings,
        };
      }
    }

    // 2e. Ingest Modified Image & Emit Canonical V2 Draft Patch
    const ingestedModified = await this.ingestion.ingestBytes({
      bytes: finalModifiedBytes,
      acquisition: 'edit',
      provenance: {
        provider: editResult.provider,
        model: editResult.model,
        derivedFromSlot: 'original-image',
        sourceUrl: originalSourceUrl ?? 'derived://original-image',
      },
    });
    if (ingestedModified.status !== 'resolved') {
      failSlot(modifiedReq, ingestedModified.failureReason);
      return {
        changed,
        mediaPlan: currentPlan,
        draftSetPatch,
        estimatedCostMicros,
        warnings,
      };
    }

    const nextState = replaceMediaSlotAsset(
      { mediaPlan: currentPlan, mediaReviewRevision },
      {
        requirement: modifiedReq,
        expectedMediaReviewRevision: mediaReviewRevision,
        asset: ingestedModified.asset,
        provenance: ingestedModified.provenance,
        rights: ingestedModified.rights,
      },
    );
    currentPlan = nextState.mediaPlan;
    mediaReviewRevision = nextState.mediaReviewRevision;

    const modifiedV2Image = buildOddPieceHotspotImage({
      url: ingestedModified.asset.url,
      width: ingestedModified.asset.width,
      height: ingestedModified.asset.height,
      assetOrigin: 'ai-edited',
      sourceUrl: originalSourceUrl ?? ingestedModified.asset.url,
      editedRegion: input.intent.intruderPartIdentity,
      editModel: `${editResult.provider}/${editResult.model}`,
    });
    Object.assign(
      draftSetPatch,
      buildOddPieceV2SlotDraftPatch('modified-image', modifiedV2Image, {
        polygon: polygonResult.polygon,
        tolerance: polygonResult.defaultTolerance,
      }),
    );
    changed = true;

    return {
      changed,
      mediaPlan: currentPlan,
      draftSetPatch,
      estimatedCostMicros,
      warnings,
    };
  }
}
