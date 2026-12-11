import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import sharp from 'sharp';
import {
  oddPieceDeepcatQueries,
  oddPieceDiscoveryQueries,
  prioritizeOddPieceDiscoveryCandidates,
} from '../domain/odd-piece-discovery-queries';
import { ConfigService } from '@nestjs/config';
import { ImageDownloadService } from '../../ai-agent/infrastructure/assets/image-download.service';
import {
  CandidateMediaSlot,
  MediaVisualCheck,
  replaceMediaSlotAsset,
} from '../domain/candidate-media-plan';
import {
  BudgetExceededError,
  PricingUnavailableError,
} from '../domain/content-engine.constants';
import { resolveEngineMediaFlags } from '../domain/engine-media-flags';
import { EnginePricingService } from '../domain/engine-pricing.service';
import { EngineBudgetService } from './engine-budget.service';
import { MediaLibraryService } from './media-library.service';
import { rankVehiclePhotoEntries } from '../domain/vehicle-photo';
import { EngineCandidateDocument } from '../schemas/engine-candidate.schema';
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
  BinaryMask2D,
  extractNormalizedPolygonFromMask,
  validateOddPiecePostEdit,
} from '../domain/odd-piece-mask-geometry';
import { oddPieceMaxMaskAreaRatio } from '../domain/odd-piece-mask-cap';
import {
  clipMaskToBoxes,
  describeInstancePosition,
  measureInstanceChanges,
  restoreBadgesSoftly,
  normalizedBoxToRect,
  GRILLE_MIN_SHAPE_CHANGE_SHARE,
  GRILLE_SHAPE_BLUR_SHARE,
  SHAPE_CHANGED_PIXEL_DELTA,
  unchangedInstances,
  type InstanceChange,
  cropBinaryMask,
  isRetryableProviderFailure,
  maskBounds,
  planOddPieceEditCrop,
} from '../domain/odd-piece-edit-frame';
import {
  buildOddPieceHotspotImage,
  buildOddPieceV2SlotDraftPatch,
} from '../domain/odd-piece-v2-draft.builder';
import {
  compositeMaskedEditRgba,
  decodeMaskPng,
  encodePng,
  resizeBinaryMaskNearest,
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
/** Library photos of the donor car checked for a usable part crop. */
const DONOR_PHOTOS_TRIED = 2;
/** Context kept around the donor part, as a share of its own size. */
const DONOR_CROP_MARGIN_SHARE = 0.08;

/**
 * Cuts the largest instance of the donor part (with a little context) out of
 * the donor photo and blurs the donor's own badges inside it.
 */
export async function cropDonorPart(
  bytes: Buffer,
  partBoxes: readonly { x: number; y: number; width: number; height: number }[],
  badgeBoxes: readonly { x: number; y: number; width: number; height: number }[],
): Promise<Buffer | null> {
  const meta = await sharp(bytes).metadata();
  const W = meta.width ?? 0;
  const H = meta.height ?? 0;
  if (!W || !H || partBoxes.length === 0) return null;
  // One instance is enough to show the design, and a tight crop keeps the
  // rest of the donor car (and its badges) out of the edit model's view.
  const largest = [...partBoxes].sort(
    (a, b) => b.width * b.height - a.width * a.height,
  )[0];
  const x0 = largest.x;
  const y0 = largest.y;
  const x1 = largest.x + largest.width;
  const y1 = largest.y + largest.height;
  const mx = (x1 - x0) * DONOR_CROP_MARGIN_SHARE;
  const my = (y1 - y0) * DONOR_CROP_MARGIN_SHARE;
  const left = Math.max(0, Math.floor((x0 - mx) * W));
  const top = Math.max(0, Math.floor((y0 - my) * H));
  const width = Math.min(W, Math.ceil((x1 + mx) * W)) - left;
  const height = Math.min(H, Math.ceil((y1 + my) * H)) - top;
  if (width < 32 || height < 32) return null;
  const rect = { left, top, width, height };
  const blurs: sharp.OverlayOptions[] = [];
  for (const b of badgeBoxes) {
    const bl = Math.max(left, Math.floor((b.x - b.width * 0.15) * W));
    const bt = Math.max(top, Math.floor((b.y - b.height * 0.15) * H));
    const br = Math.min(left + width, Math.ceil((b.x + b.width * 1.15) * W));
    const bb = Math.min(top + height, Math.ceil((b.y + b.height * 1.15) * H));
    if (br - bl < 4 || bb - bt < 4) continue;
    const patch = await sharp(bytes)
      .extract({ left: bl, top: bt, width: br - bl, height: bb - bt })
      .blur(Math.max(3, Math.min(br - bl, bb - bt) / 3))
      .toBuffer();
    blurs.push({ input: patch, left: bl - left, top: bt - top });
  }
  const cropped = await sharp(bytes).extract(rect).png().toBuffer();
  const out = blurs.length
    ? await sharp(cropped).composite(blurs).png().toBuffer()
    : cropped;
  // Large enough to read the design, small enough to stay cheap.
  return sharp(out)
    .resize({ width: 768, height: 768, fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer();
}
// nano-banana returns standard ratios (3:2, 4:3, 16:9); only the masked part is
// pasted back, so a few percent of stretch is invisible.
const MAX_EDITED_ASPECT_RATIO_DELTA = 0.06;

function encodeBinaryMaskPng(mask: BinaryMask2D): Buffer {
  const data = new Uint8Array(mask.width * mask.height * 4);
  for (let i = 0; i < mask.data.length; i += 1) {
    const v = mask.data[i] > 0 ? 255 : 0;
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  return encodePng({ width: mask.width, height: mask.height, data });
}

async function decodeBinaryMask(
  maskBytes: Buffer,
  threshold = 128,
): Promise<BinaryMask2D> {
  try {
    return decodeMaskPng(maskBytes, threshold);
  } catch {
    const { data, info } = await sharp(maskBytes)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const pixelCount = info.width * info.height;
    const maskData = new Uint8Array(pixelCount);
    for (let i = 0; i < pixelCount; i += 1) {
      const offset = i * 4;
      const luma =
        0.299 * data[offset] +
        0.587 * data[offset + 1] +
        0.114 * data[offset + 2];
      const effective = (luma * data[offset + 3]) / 255;
      maskData[i] = effective >= threshold ? 1 : 0;
    }
    return { width: info.width, height: info.height, data: maskData };
  }
}

/**
 * End-to-end cloud media enrichment pipeline for Cars Odd Piece V2
 * (Single-Image Hotspot, roadmap §16.7 & §30.22).
 *
 * Pipeline:
 * 1. Resolve flags fail-closed (enrichment, segmentation, editing).
 * 2. Discover & ingest authentic `original-image` (unless human-settled).
 * 3. Optionally fetch intruder reference image bytes (SSRF-guarded).
 * 4. Verify per-image pricing fail-closed before any paid segmentation/edit call.
 * 5. Reserve & settle budget via `EngineBudgetService` around part segmentation ->
 *    extract & validate normalized hotspot polygon BEFORE paying for image editing
 *    (saves budget on bad masks).
 * 6. Reserve & settle budget around cloud reference-guided localized edit ->
 *    deterministic pixel-lock composite (via sharp RGBA) -> Post-Edit QA ->
 *    high-quality JPEG encoding (Q92, fallback Q85) -> ingest `modified-image`.
 * 7. Emit canonical `mediaPlan` + complete V2 `draftSetPatch` (`originalImage`,
 *    `modifiedImage`, `hotspot`) ready for `validateOddPieceHotspotPayload`.
 */
@Injectable()
export class OddPieceMediaEnrichmentService {
  private readonly logger = new Logger(OddPieceMediaEnrichmentService.name);

  /** Overridable in unit tests to exercise JPEG size fallback deterministically. */
  maxModifiedImageBytes = ENGINE_IMAGE_MAX_BYTES;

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
    @Optional()
    @Inject(EngineBudgetService)
    private readonly budget?: EngineBudgetService,
    @Optional()
    @Inject(MediaLibraryService)
    private readonly library?: MediaLibraryService,
    @Optional()
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates?: Model<EngineCandidateDocument>,
  ) {}

  /**
   * A close-up of the real donor part, cut from the owner's photo library:
   * the edit model then copies a design it can see instead of redrawing one
   * from the donor's name (which mostly gave back the host's own part).
   * The donor's badge is blurred out so it cannot be copied across.
   */
  private async findDonorPartReference(input: {
    jobId: string;
    candidateId: string;
    intent: OddPieceMediaIntent;
  }): Promise<{ bytes: Buffer; libraryEntryId: string } | null> {
    const { intent } = input;
    if (
      !this.library ||
      !this.visualCheck ||
      !intent.intruderVehicleIdentity ||
      !intent.viewType
    ) {
      return null;
    }
    const matches = await this.library
      .findVehiclePhotos({
        targetVehicleIdentity: intent.intruderVehicleIdentity,
        targetVehicleLabel: intent.intruderVehicleLabel,
        viewType: intent.viewType,
        intruderPartIdentity: intent.intruderPartIdentity,
      })
      .catch(() => []);
    for (const entry of matches.slice(0, DONOR_PHOTOS_TRIED)) {
      const stored = await this.ingestion
        .readStoredBytes?.(entry.asset.url)
        .catch(() => null);
      if (!stored?.bytes?.length) continue;
      const verdict = await this.visualCheck.checkOddPieceOriginal({
        jobId: input.jobId,
        reservationKey: `${input.candidateId}:donor-part:lib:${entry.id}`,
        imageBytes: stored.bytes,
        imageMimetype: stored.mimetype || entry.asset.mimetype,
        targetVehicleIdentity: intent.intruderVehicleIdentity,
        targetVehicleLabel: intent.intruderVehicleLabel,
        viewType: intent.viewType,
        intruderPartIdentity: intent.intruderPartIdentity,
        partDescription:
          intent.segmentationPrompt?.trim() ||
          intent.intruderPartIdentity.replace(/-/g, ' '),
      });
      const check = verdict.oddPieceCheck;
      // The donor photo only has to show the right car's part; a badge or
      // banner that would spoil a question does not matter here.
      if (
        !check?.showsTargetVehicle ||
        check.generationMatches === false ||
        !check.partVisible ||
        !check.partBoxes?.length
      ) {
        continue;
      }
      try {
        const crop = await cropDonorPart(
          stored.bytes,
          check.partBoxes,
          check.badgeBoxes ?? [],
        );
        if (crop) return { bytes: crop, libraryEntryId: entry.id };
      } catch {
        // try the next photo
      }
    }
    return null;
  }

  private async usedLibraryUrlsFor(
    assetUrls: readonly string[],
  ): Promise<ReadonlySet<string>> {
    if (!this.candidates || assetUrls.length <= 1) return new Set();
    try {
      const rows = await this.candidates
        .find({ 'mediaPlan.asset.url': { $in: [...assetUrls] } })
        .select({ 'mediaPlan.asset.url': 1 })
        .sort({ updatedAt: -1 })
        .limit(200)
        .lean()
        .exec();
      const used = new Set<string>();
      for (const row of rows) {
        const plan = Array.isArray(row.mediaPlan) ? row.mediaPlan : [];
        for (const slot of plan) {
          const url = (slot as { asset?: { url?: unknown } } | null)?.asset
            ?.url;
          if (typeof url === 'string' && url) used.add(url);
        }
      }
      return used;
    } catch {
      return new Set();
    }
  }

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
      if (!this.discovery && !this.library) {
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

      const rejectionReasons: string[] = [];
      let evaluatedRejectCount = 0;
      let uncheckedCount = 0;
      let downloadFailCount = 0;
      let visionChecksRun = 0;
      let libraryResolved = false;

      // 1a. Try the owner's tagged vehicle-photo library BEFORE Commons discovery.
      if (
        this.library &&
        input.intent.targetVehicleIdentity &&
        input.intent.intruderPartIdentity &&
        input.intent.viewType
      ) {
        const vehicleQuery = {
          targetVehicleIdentity: input.intent.targetVehicleIdentity,
          targetVehicleLabel: input.intent.targetVehicleLabel,
          viewType: input.intent.viewType,
          intruderPartIdentity: input.intent.intruderPartIdentity,
        };
        let libraryMatches = await this.library.findVehiclePhotos(vehicleQuery);
        if (libraryMatches.length > 1) {
          const usedUrls = await this.usedLibraryUrlsFor(
            libraryMatches.map((entry) => entry.asset.url),
          );
          if (usedUrls.size > 0) {
            libraryMatches = rankVehiclePhotoEntries(
              libraryMatches,
              vehicleQuery,
              usedUrls,
            );
          }
        }

        for (const libEntry of libraryMatches) {
          if (visionChecksRun >= MAX_ODD_PIECE_VISION_CHECKS) break;
          const stored = await this.ingestion.readStoredBytes?.(
            libEntry.asset.url,
          );
          if (!stored?.bytes?.length) {
            rejectionReasons.push('library photo bytes unavailable');
            continue;
          }

          const libMimetype = stored.mimetype || libEntry.asset.mimetype;
          visionChecksRun += 1;
          const verdict = await this.visualCheck.checkOddPieceOriginal({
            jobId: input.jobId,
            reservationKey: `${input.candidateId}:original-image:lib:${libEntry.id}`,
            imageBytes: stored.bytes,
            imageMimetype: libMimetype,
            targetVehicleIdentity: input.intent.targetVehicleIdentity,
            targetVehicleLabel: input.intent.targetVehicleLabel,
            viewType: input.intent.viewType,
            intruderPartIdentity: input.intent.intruderPartIdentity,
            partDescription:
              input.intent.segmentationPrompt?.trim() ||
              input.intent.intruderPartIdentity.replace(/-/g, ' '),
          });

          if (verdict.status === 'clear') {
            const sourceUrl = `library://${libEntry.id}`;
            const nextState = replaceMediaSlotAsset(
              { mediaPlan: currentPlan, mediaReviewRevision },
              {
                requirement: originalReq,
                expectedMediaReviewRevision: mediaReviewRevision,
                asset: libEntry.asset,
                provenance: {
                  acquisition: 'upload',
                  provider: 'library',
                  libraryEntryId: libEntry.id,
                  sourceUrl,
                  licenceNote: 'owner-supplied',
                },
                rights: { status: 'UNKNOWN', source: 'unrecorded' },
                visualCheck: verdict,
              },
            );
            currentPlan = nextState.mediaPlan;
            mediaReviewRevision = nextState.mediaReviewRevision;
            originalSlot = currentPlan.find(
              (s) => s.slotKey === 'original-image',
            );
            originalBytes = stored.bytes;
            originalMimetype = libMimetype;
            originalSourceUrl = sourceUrl;
            originalWidth = libEntry.asset.width;
            originalHeight = libEntry.asset.height;

            const originalV2Image = buildOddPieceHotspotImage({
              url: libEntry.asset.url,
              width: libEntry.asset.width,
              height: libEntry.asset.height,
              assetOrigin: 'authentic',
              sourceUrl,
              licenceNote: 'owner-supplied',
            });
            Object.assign(
              draftSetPatch,
              buildOddPieceV2SlotDraftPatch('original-image', originalV2Image),
            );
            changed = true;
            libraryResolved = true;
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
      }

      if (!libraryResolved && !this.discovery) {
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
        } else if (rejectionReasons.length > 0) {
          failSlot(
            originalReq,
            'ODD_PIECE_NO_MATCHING_PHOTO',
            [...new Set(rejectionReasons.map((r) => r.trim()).filter(Boolean))].join(
              '; ',
            ),
          );
        } else {
          failSlot(originalReq, 'MEDIA_RETRIEVAL_NOT_CONFIGURED');
        }
        return {
          changed,
          mediaPlan: currentPlan,
          draftSetPatch,
          estimatedCostMicros,
          warnings,
        };
      }

      if (!libraryResolved && visionChecksRun >= MAX_ODD_PIECE_VISION_CHECKS) {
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
          failSlot(
            originalReq,
            'ODD_PIECE_NO_MATCHING_PHOTO',
            [...new Set(rejectionReasons.map((r) => r.trim()).filter(Boolean))].join(
              '; ',
            ) || 'Rejected all library photos',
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

      if (!libraryResolved && this.discovery) {
        const discovered: MediaDiscoveryCandidate[] = [];
        const seenImageUrls = new Set<string>();
        const addCandidates = (batch: unknown): void => {
          if (!Array.isArray(batch)) return;
          for (const item of batch as MediaDiscoveryCandidate[]) {
            const url = item?.imageUrl?.trim();
            if (!url || seenImageUrls.has(url)) continue;
            seenImageUrls.add(url);
            discovered.push(item);
            if (discovered.length >= MAX_ODD_PIECE_DISCOVERY_CANDIDATES) break;
          }
        };

        // Try Commons vehicle-category deepcat searches BEFORE free-text queries.
        // Commons may rate-limit (empty/non-JSON body); treat any failure here as
        // "no results" and fall back to the free-text queries.
        if (this.discovery.resolveVehicleCategory) {
          let vehicleCategory: string | null = null;
          try {
            vehicleCategory = await this.discovery.resolveVehicleCategory(
              input.intent.targetVehicleIdentity,
            );
          } catch (err) {
            this.logger.warn({
              event: 'engine_odd_piece_category_resolution_failed',
              jobId: input.jobId,
              candidateId: input.candidateId,
              vehicleIdentity: input.intent.targetVehicleIdentity,
              reason: sanitizeProviderErrorText(
                err instanceof Error ? err.message : String(err),
                { maxLen: 200 },
              ),
            });
          }

          if (vehicleCategory) {
            for (const query of oddPieceDeepcatQueries(
              vehicleCategory,
              input.intent.viewType,
            )) {
              if (discovered.length >= MAX_ODD_PIECE_DISCOVERY_CANDIDATES)
                break;
              try {
                const batch = await this.discovery.discoverImages({
                  query,
                  minWidth: 1024,
                  minHeight: 600,
                  limit: 8,
                });
                addCandidates(batch);
              } catch (err) {
                this.logger.warn({
                  event: 'engine_odd_piece_deepcat_search_failed',
                  jobId: input.jobId,
                  candidateId: input.candidateId,
                  query,
                  reason: sanitizeProviderErrorText(
                    err instanceof Error ? err.message : String(err),
                    { maxLen: 200 },
                  ),
                });
              }
            }
          }
        }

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
            addCandidates(batch);
          }
        } catch (err) {
          if (discovered.length === 0) {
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
          this.logger.warn({
            event: 'engine_odd_piece_fallback_search_failed',
            jobId: input.jobId,
            candidateId: input.candidateId,
            collectedCount: discovered.length,
            reason: sanitizeProviderErrorText(
              err instanceof Error ? err.message : String(err),
              { maxLen: 200 },
            ),
          });
        }

        if (discovered.length === 0) {
          if (rejectionReasons.length > 0) {
            failSlot(
              originalReq,
              'ODD_PIECE_NO_MATCHING_PHOTO',
              [
                ...new Set(
                  rejectionReasons.map((r) => r.trim()).filter(Boolean),
                ),
              ].join('; '),
            );
          } else {
            failSlot(originalReq, 'MEDIA_DISCOVERY_NO_CANDIDATES');
          }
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

        for (let idx = 0; idx < candidates.length; idx++) {
          if (visionChecksRun >= MAX_ODD_PIECE_VISION_CHECKS) break;
          const candidate = candidates[idx];
          let downloadedBytes: Buffer;
          let downloadedMimetype: string;
          try {
            const fetched = await this.downloader.fetchImage(
              candidate.imageUrl,
              {
                maxBytes: ENGINE_IMAGE_MAX_BYTES,
              },
            );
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

        if (
          !chosen ||
          !fetchedBytes ||
          !fetchedMimetype ||
          !chosenVisualCheck
        ) {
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

    if (!this.budget) {
      failSlot(
        modifiedReq,
        'MEDIA_BUDGET_UNAVAILABLE',
        'EngineBudgetService is not configured',
      );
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

    const reservePaidCall = async (params: {
      reservationId: string;
      stage: 'media_segmentation' | 'media_edit';
      provider: string;
      model: string;
    }): Promise<boolean> => {
      try {
        await this.budget!.reserve({
          reservationId: params.reservationId,
          jobId: input.jobId,
          stage: params.stage,
          provider: params.provider,
          model: params.model,
          expected: { images: 1 },
        });
        return true;
      } catch (err) {
        if (err instanceof BudgetExceededError) {
          failSlot(
            modifiedReq,
            err.scope === 'monthly'
              ? 'MONTHLY_BUDGET_EXCEEDED'
              : 'BATCH_CAP_EXCEEDED',
            err.message,
          );
        } else if (err instanceof PricingUnavailableError) {
          failSlot(modifiedReq, 'MEDIA_PRICING_UNAVAILABLE', err.message);
        } else {
          failSlot(
            modifiedReq,
            'BUDGET_RESERVATION_FAILED',
            err instanceof Error ? err.message : String(err),
          );
        }
        return false;
      }
    };

    // Reference for the donor part: first a crop from the owner's library,
    // then (best-effort, SSRF-guarded) a web photo of the donor car.
    let referenceImageBytes: Buffer | undefined;
    let referenceMimetype: string | undefined;
    const donorPart = await this.findDonorPartReference(input).catch(() => null);
    this.logger.log({
      event: 'odd_piece_donor_part',
      candidateId: input.candidateId,
      found: Boolean(donorPart),
      libraryEntryId: donorPart?.libraryEntryId,
    });
    if (donorPart) {
      referenceImageBytes = donorPart.bytes;
      referenceMimetype = 'image/png';
    } else if (this.discovery && input.intent.intruderSearchQuery?.trim()) {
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

    const bail = () => ({
      changed,
      mediaPlan: currentPlan,
      draftSetPatch,
      estimatedCostMicros,
      warnings,
    });

    /**
     * One paid provider call with its own budget reservation; a timeout,
     * dropped connection, rate limit or 5xx gets one more attempt under a
     * separate reservation.
     */
    const budget = this.budget!;
    const segmentation = this.segmentation!;
    const editing = this.editing!;
    let editReservationId = '';
    const runPaidCall = async <T>(params: {
      reservationId: string;
      stage: 'media_segmentation' | 'media_edit';
      provider: string;
      model: string;
      costMicros: number;
      fallbackCode: string;
      call: () => Promise<T>;
    }): Promise<T | null> => {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const reservationId =
          attempt === 0 ? params.reservationId : `${params.reservationId}:retry`;
        if (
          !(await reservePaidCall({
            reservationId,
            stage: params.stage,
            provider: params.provider,
            model: params.model,
          }))
        ) {
          return null;
        }
        try {
          const result = await params.call();
          estimatedCostMicros += params.costMicros;
          if (params.stage === 'media_edit') editReservationId = reservationId;
          await budget
            .settle({ reservationId, imageCount: 1 })
            .catch(() => undefined);
          return result;
        } catch (err) {
          const rejected =
            (err as { definitelyNotBilled?: unknown })?.definitelyNotBilled ===
            true;
          if (!rejected) {
            estimatedCostMicros += params.costMicros;
          }
          await budget
            .settle({
              reservationId,
              ...(rejected ? { providerRejected: true } : { timedOut: true }),
            })
            .catch(() => undefined);
          const code =
            err instanceof MediaProviderError ? err.code : params.fallbackCode;
          const message = err instanceof Error ? err.message : String(err);
          if (attempt === 0 && isRetryableProviderFailure(code, message)) {
            this.logger.warn({
              event: 'engine_odd_piece_provider_retry',
              jobId: input.jobId,
              candidateId: input.candidateId,
              stage: params.stage,
              code,
            });
            continue;
          }
          failSlot(modifiedReq, code, message);
          return null;
        }
      }
      return null;
    };

    // 2a. Part Segmentation
    const segResult = await runPaidCall({
      reservationId: `${input.jobId}:${input.candidateId}:odd-piece:segmentation`,
      stage: 'media_segmentation',
      provider: this.segmentation.providerName,
      model: this.segmentation.modelName,
      costMicros: segCostMicros,
      fallbackCode: 'SEGMENTATION_FAILED',
      call: () =>
        segmentation.segmentPart({
          imageBytes: originalBytes,
          imageMimetype: originalMimetype,
          partPrompt: input.intent.segmentationPrompt,
        }),
    });
    if (!segResult) return bail();

    // 2b. Decode Mask + Resize to original size + Extract Normalized Hotspot Polygon BEFORE paying for edit
    let binaryMask: BinaryMask2D;
    try {
      binaryMask = await decodeBinaryMask(segResult.maskPngBytes);
      if (
        binaryMask.width !== originalWidth ||
        binaryMask.height !== originalHeight
      ) {
        binaryMask = resizeBinaryMaskNearest(
          binaryMask,
          originalWidth,
          originalHeight,
        );
      }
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

    const clip = clipMaskToBoxes(
      binaryMask,
      originalSlot?.visualCheck?.oddPieceCheck?.partBoxes ?? [],
    );
    binaryMask = clip.mask;

    const maxAreaRatio = oddPieceMaxMaskAreaRatio({
      partIdentity: input.intent.intruderPartIdentity,
      partFrameShare: originalSlot?.visualCheck?.oddPieceCheck?.partFrameShare,
    });
    const polygonResult = extractNormalizedPolygonFromMask(binaryMask, {
      maxAreaRatio,
    });
    if (!polygonResult.ok) {
      failSlot(modifiedReq, polygonResult.code, polygonResult.message);
      return {
        changed,
        mediaPlan: currentPlan,
        draftSetPatch,
        estimatedCostMicros,
        warnings,
      };
    }

    this.logger.log({
      event: 'odd_piece_mask_area',
      candidateId: input.candidateId,
      part: input.intent.intruderPartIdentity,
      areaRatio: Number(polygonResult.areaRatio.toFixed(4)),
      maxAreaRatio: Number(maxAreaRatio.toFixed(4)),
      maskSource: clip.source,
    });

    // 2c. Cloud Localized Image Edit. The edit model only returns fixed
    // frame shapes, so it sees a crop of the photo with a supported shape
    // that holds the whole mask; the edited crop is pasted back below.
    const editCrop = planOddPieceEditCrop({
      width: originalWidth,
      height: originalHeight,
      maskBounds: maskBounds(binaryMask),
    });
    let editInputBytes = originalBytes;
    let editInputMimetype = originalMimetype;
    let editMaskBytes = encodeBinaryMaskPng(binaryMask);
    if (editCrop) {
      try {
        editInputBytes = await sharp(originalBytes)
          .extract(editCrop)
          .png()
          .toBuffer();
        editInputMimetype = 'image/png';
        editMaskBytes = encodeBinaryMaskPng(cropBinaryMask(binaryMask, editCrop));
      } catch {
        failSlot(modifiedReq, 'PIXEL_LOCK_DECODE_FAILED', 'Edit crop failed');
        return bail();
      }
    }

    const polygon = polygonResult;
    const isGrille = input.intent.intruderPartIdentity === 'front-grille';
    /** Grille boxes whose overall shape, fine detail blurred away, kept. */
    const grilleShapeUnchanged = async (
      original: RgbaImage,
      edited: RgbaImage,
      boxes: readonly { x: number; y: number; width: number; height: number }[],
    ): Promise<InstanceChange[]> => {
      const out: InstanceChange[] = [];
      for (const box of boxes) {
        const rect = normalizedBoxToRect(box, original.width, original.height);
        if (!rect) continue;
        const sigma = Math.max(
          0.3,
          GRILLE_SHAPE_BLUR_SHARE * Math.min(rect.width, rect.height),
        );
        const blurred = (img: RgbaImage) =>
          sharp(Buffer.from(img.data.buffer, img.data.byteOffset, img.data.byteLength), {
            raw: { width: img.width, height: img.height, channels: 4 },
          })
            .extract(rect)
            .removeAlpha()
            .blur(sigma)
            .raw()
            .toBuffer();
        try {
          const [a, b] = await Promise.all([blurred(original), blurred(edited)]);
          let changed = 0;
          const pixels = a.length / 3;
          for (let i = 0; i < a.length; i += 3) {
            const d =
              (Math.abs(a[i] - b[i]) +
                Math.abs(a[i + 1] - b[i + 1]) +
                Math.abs(a[i + 2] - b[i + 2])) /
              3;
            if (d > SHAPE_CHANGED_PIXEL_DELTA) changed += 1;
          }
          const changedShare = pixels ? changed / pixels : 0;
          if (changedShare < GRILLE_MIN_SHAPE_CHANGE_SHARE) {
            out.push({ box, pixels, changedShare });
          }
        } catch {
          // A measuring failure never blocks; the vision check still runs.
        }
      }
      return out;
    };
    const partBoxes = originalSlot?.visualCheck?.oddPieceCheck?.partBoxes ?? [];
    const badgeBoxes =
      originalSlot?.visualCheck?.oddPieceCheck?.badgeBoxes ?? [];
    const produceModified = async (
      attempt: number,
      feedback?: string,
    ): Promise<{
      bytes: Buffer;
      editResult: Awaited<ReturnType<ImageEditingProvider['editImage']>>;
      unchanged: InstanceChange[];
    } | null> => {
      const editResult = await runPaidCall({
        reservationId: `${input.jobId}:${input.candidateId}:odd-piece:edit${attempt === 0 ? '' : ':redo'}`,
        stage: 'media_edit',
        provider: editing.providerName,
        model: editing.modelName,
        costMicros: editCostMicros,
        fallbackCode: 'IMAGE_EDIT_FAILED',
        call: () =>
          editing.editImage({
            originalImageBytes: editInputBytes,
            originalMimetype: editInputMimetype,
            maskPngBytes: editMaskBytes,
            referenceImageBytes,
            referenceMimetype,
            instruction: feedback
              ? `${input.intent.editInstruction}\nA previous attempt was rejected: ${feedback}. Fix exactly that.`
              : input.intent.editInstruction,
            editedRegion: input.intent.intruderPartIdentity,
          }),
      });
      if (!editResult) return null;

      // 2d. Deterministic Pixel-Lock Compositing & Post-Edit QA (always via sharp RGBA)
      let origRgba: RgbaImage;
      let editedWidth: number;
      let editedHeight: number;
      try {
        const origDecoded = await sharp(originalBytes)
          .ensureAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true });
        origRgba = {
          width: origDecoded.info.width,
          height: origDecoded.info.height,
          data: new Uint8Array(
            origDecoded.data.buffer,
            origDecoded.data.byteOffset,
            origDecoded.data.byteLength,
          ),
        };

        const editedMeta = await sharp(editResult.imageBytes).metadata();
        if (
          !editedMeta.width ||
          !editedMeta.height ||
          editedMeta.width <= 0 ||
          editedMeta.height <= 0
        ) {
          throw new Error('Edited image dimensions missing');
        }
        editedWidth = editedMeta.width;
        editedHeight = editedMeta.height;
      } catch {
        failSlot(modifiedReq, 'PIXEL_LOCK_DECODE_FAILED');
        return null;
      }

      // The frame the edit model was given: the crop, or the whole photo.
      const frame = editCrop ?? {
        left: 0,
        top: 0,
        width: origRgba.width,
        height: origRgba.height,
      };
      const frameAspect = frame.width / frame.height;
      const editedAspect = editedWidth / editedHeight;
      const aspectDelta = Math.abs(editedAspect - frameAspect) / frameAspect;
      if (aspectDelta > MAX_EDITED_ASPECT_RATIO_DELTA) {
        failSlot(
          modifiedReq,
          'ODD_PIECE_IMAGE_DIMENSIONS_MISMATCH',
          `Edited image ${editedWidth}x${editedHeight} aspect ratio differs from ${editCrop ? 'edit crop' : 'original'} ${frame.width}x${frame.height} by ${(aspectDelta * 100).toFixed(1)}% (max 6%)`,
        );
        return null;
      }

      let editedRgba: RgbaImage;
      try {
        let editedPipeline = sharp(editResult.imageBytes);
        if (editedWidth !== frame.width || editedHeight !== frame.height) {
          editedPipeline = editedPipeline.resize(frame.width, frame.height, {
            fit: 'fill',
          });
        }
        const editedFrame = await editedPipeline
          .ensureAlpha()
          .raw()
          .toBuffer();
        const fullBytes = editCrop
          ? await sharp(originalBytes)
              .ensureAlpha()
              .composite([
                {
                  input: editedFrame,
                  raw: { width: frame.width, height: frame.height, channels: 4 },
                  left: frame.left,
                  top: frame.top,
                },
              ])
              .raw()
              .toBuffer({ resolveWithObject: true })
          : { data: editedFrame, info: { width: frame.width, height: frame.height } };
        editedRgba = {
          width: fullBytes.info.width,
          height: fullBytes.info.height,
          data: new Uint8Array(
            fullBytes.data.buffer,
            fullBytes.data.byteOffset,
            fullBytes.data.byteLength,
          ),
        };
      } catch {
        failSlot(modifiedReq, 'PIXEL_LOCK_DECODE_FAILED');
        return null;
      }

      const alignedMask =
        binaryMask.width === origRgba.width &&
        binaryMask.height === origRgba.height
          ? binaryMask
          : resizeBinaryMaskNearest(binaryMask, origRgba.width, origRgba.height);

      // The car's own badge comes back over the edit with soft edges: no
      // donor logo where the badge sits, and no hard patch around it.
      const compositeMask = alignedMask;
      const composited = restoreBadgesSoftly(
        origRgba,
        compositeMaskedEditRgba(origRgba, editedRgba, compositeMask, {
          featherRadiusPx: 3,
        }),
        badgeBoxes,
      );

      const qa = validateOddPiecePostEdit({
        original: origRgba,
        edited: composited,
        mask: compositeMask,
        polygon: polygon.polygon,
        tolerance: polygon.defaultTolerance,
        featherRadiusPx: 3,
      });
      if (!qa.passed) {
        failSlot(
          modifiedReq,
          qa.issues[0]?.code ?? 'POST_EDIT_QA_FAILED',
          qa.issues[0]?.message,
        );
        return null;
      }

      const rawBuffer = Buffer.from(
        composited.data.buffer,
        composited.data.byteOffset,
        composited.data.byteLength,
      );
      const rawInput = {
        raw: {
          width: composited.width,
          height: composited.height,
          channels: 4 as const,
        },
      };
      let finalModifiedBytes: Buffer;
      try {
        finalModifiedBytes = await sharp(rawBuffer, rawInput)
          .flatten()
          .jpeg({ quality: 92, mozjpeg: true, chromaSubsampling: '4:4:4' })
          .toBuffer();
        if (finalModifiedBytes.length > this.maxModifiedImageBytes) {
          finalModifiedBytes = await sharp(rawBuffer, rawInput)
            .flatten()
            .jpeg({ quality: 85, mozjpeg: true, chromaSubsampling: '4:4:4' })
            .toBuffer();
        }
        if (finalModifiedBytes.length > this.maxModifiedImageBytes) {
          finalModifiedBytes = await sharp(rawBuffer, rawInput)
            .flatten()
            .jpeg({ quality: 75, mozjpeg: true })
            .toBuffer();
        }
      } catch {
        failSlot(modifiedReq, 'PIXEL_LOCK_ENCODE_FAILED');
        return null;
      }

      if (finalModifiedBytes.length > this.maxModifiedImageBytes) {
        failSlot(
          modifiedReq,
          'IMAGE_TOO_LARGE',
          `Modified JPEG is ${finalModifiedBytes.length} bytes after quality 85 fallback (max ${this.maxModifiedImageBytes})`,
        );
        return null;
      }

      const unchanged = unchangedInstances(
        measureInstanceChanges({
          original: origRgba,
          edited: composited,
          mask: compositeMask,
          boxes: partBoxes,
        }),
      );
      if (unchanged.length === 0 && isGrille) {
        unchanged.push(
          ...(await grilleShapeUnchanged(origRgba, composited, partBoxes)),
        );
      }
      return { bytes: finalModifiedBytes, editResult, unchanged };
    };

    // Close-up of the part, for the before/after check.
    const partBounds = maskBounds(binaryMask);
    const zoom = partBounds
      ? (() => {
          const padX = Math.max(partBounds.width, 64);
          const padY = Math.max(partBounds.height, 64);
          const left = Math.max(0, partBounds.left - padX);
          const top = Math.max(0, partBounds.top - padY);
          return {
            left,
            top,
            width: Math.min(originalWidth, partBounds.left + partBounds.width + padX) - left,
            height: Math.min(originalHeight, partBounds.top + partBounds.height + padY) - top,
          };
        })()
      : null;
    const closeUp = async (bytes: Buffer) =>
      (zoom ? sharp(bytes).extract(zoom) : sharp(bytes))
        .resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 90 })
        .toBuffer();
    const originalCloseUp = await closeUp(originalBytes).catch(() => null);

    const partName = input.intent.intruderPartIdentity.replace(/-/g, ' ');
    let donorLogoFallback = false;
    let produced = await produceModified(0);
    if (!produced) return bail();
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const suffix = attempt === 0 ? '' : ':redo';
      let issues: string[] = [];
      let reason: string | undefined;
      let checkedBy: 'pixels' | 'vision' | 'none' = 'none';
      if (produced.unchanged.length > 0) {
        // Measured, not guessed: an instance of the part barely changed.
        checkedBy = 'pixels';
        issues = produced.unchanged.map(
          (c) =>
            `the ${describeInstancePosition(c.box)} ${partName} was not changed (only ${Math.round(c.changedShare * 100)}% of it differs) — redraw it clearly in the new design`,
        );
      } else if (originalCloseUp && this.visualCheck?.checkOddPieceEdit) {
        const editedCloseUp = await closeUp(produced.bytes).catch(() => null);
        if (editedCloseUp) {
          const verdict = await this.visualCheck.checkOddPieceEdit({
            jobId: input.jobId,
            reservationKey: `${input.candidateId}:modified-image:check${suffix}`,
            originalBytes: originalCloseUp,
            editedBytes: editedCloseUp,
            mimetype: 'image/jpeg',
            targetVehicleLabel: input.intent.targetVehicleLabel,
            intruderVehicleLabel: input.intent.intruderVehicleLabel,
            intruderPartIdentity: input.intent.intruderPartIdentity,
          });
          checkedBy = 'vision';
          if (verdict.status === 'rejected') {
            issues = verdict.issues;
            reason = verdict.reason;
          }
        }
      }
      this.logger.log({
        event: 'odd_piece_edit_check',
        candidateId: input.candidateId,
        attempt,
        checkedBy,
        issues,
      });
      if (issues.length === 0) break;
      if (attempt === 1) {
        // A grille that came out right except for the donor's logo is kept
        // as an easy question rather than lost; any other fault fails.
        if (
          isGrille &&
          issues.length === 1 &&
          issues[0] === 'added logo or text'
        ) {
          donorLogoFallback = true;
          break;
        }
        failSlot(
          modifiedReq,
          'ODD_PIECE_EDIT_REJECTED',
          [issues.join(', '), reason].filter(Boolean).join(' — '),
        );
        return bail();
      }
      const redo = await produceModified(1, issues.join('; '));
      if (!redo) return bail();
      produced = redo;
    }
    const { bytes: finalModifiedBytes, editResult } = produced;

    // 2e. Ingest Modified Image & Emit Canonical V2 Draft Patch
    const ingestedModified = await this.ingestion.ingestBytes({
      bytes: finalModifiedBytes,
      acquisition: 'edit',
      provenance: {
        provider: editResult.provider,
        model: editResult.model,
        reservationId: editReservationId,
        derivedFromSlot: 'original-image',
        sourceUrl: originalSourceUrl ?? 'derived://original-image',
      },
    });
    if (ingestedModified.status !== 'resolved') {
      failSlot(
        modifiedReq,
        ingestedModified.failureReason,
        ingestedModified.detail,
      );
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
        ...(polygonResult.secondaryPolygon
          ? { secondaryPolygon: polygonResult.secondaryPolygon }
          : {}),
        tolerance: polygonResult.defaultTolerance,
      }),
    );
    if (donorLogoFallback) {
      draftSetPatch['draft.mechanicPayload.difficulty'] = 'easy';
      warnings.push('ODD_PIECE_DONOR_LOGO_VISIBLE');
      this.logger.log({
        event: 'odd_piece_donor_logo_fallback',
        candidateId: input.candidateId,
      });
    }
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
