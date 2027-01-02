import { laqathaPayloadProblems } from '../domain/laqatha-films';
import { travelCallContractProblems } from '../domain/travel-call-places';
import type { TravelCallPayload } from '../../world-content/domain/world-content.types';
import { top5PayloadProblems } from '../../live-game-sessions/domain/top5-content';
import { validateLaTahriqhaPayload } from '../../world-content/domain/la-tahriqha-content.policy';
import { qassaAtharPayloadProblems } from '../../live-game-sessions/domain/qassa-athar-content';
import type { LaTahriqhaPayload } from '../../world-content/domain/world-content.types';
import { checkNotesOf } from '../domain/check-notes';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ClientSession, Connection, FilterQuery, Model, Types } from 'mongoose';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { withDistinctAcceptedAnswers } from '../domain/accepted-answers';
import {
  bombMaxAnswers,
  isTextCardPayload,
} from '../../world-content/domain/bomb-content.policy';
import { isMarhalaDifficulty } from '../../world-content/domain/marhala-content.policy';
import { AuthenticatedUser } from '../../auth/auth.types';
import { ContentItemService } from '../../world-content/application/content-item.service';
import {
  toChallengeTypeView,
  toScopeView,
} from '../../world-content/application/world-content.mapper';
import {
  ContentItemStatus,
  ODD_PIECE_SLUG,
  QASSA_ATHAR_SLUG,
} from '../../world-content/domain/world-content.constants';
import { CreateContentItemDto } from '../../world-content/dto/content-item.dto';
import { ChallengeTypeRepository } from '../../world-content/persistence/challenge-type.repository';
import { ScopeRepository } from '../../world-content/persistence/scope.repository';
import { WorldRepository } from '../../world-content/persistence/world.repository';
import { isGenerationSpecificationComplete } from '../domain/generation-specification';
import { World } from '../../world-content/schemas/world.schema';
import { Scope } from '../../world-content/schemas/scope.schema';
import { ContentItem } from '../../world-content/schemas/content-item.schema';
import { EngineInventoryFence } from '../schemas/engine-inventory-fence.schema';
import {
  CandidateReviewEvent,
  EngineCandidateDocument,
  ScreenFinding,
} from '../schemas/engine-candidate.schema';
import { EngineCostEntryDocument } from '../schemas/engine-cost-entry.schema';
import { EngineDraftPublicationDocument } from '../schemas/engine-draft-publication.schema';
import { EngineJobDocument } from '../schemas/engine-job.schema';
import {
  AUTHORING_BLOCKERS,
  AuthoringContextService,
  AuthoringContextUnavailableError,
} from './authoring-context.service';
import {
  BulkApproveAndPublishDto,
  CandidateApprovalDto,
  CandidateAssessmentDto,
  CandidateEditDto,
  CandidateRejectionDto,
  ReviewCandidateQueryDto,
} from '../presentation/content-engine-review.dto';
import type { CandidateMediaReviewService } from './candidate-media-review.service';
import {
  resolveCanonicalWorld,
  resolveCanonicalScope,
  resolveCanonicalChallengeType,
  resolveHistoricalTarget,
} from './authoring-target-resolver';
import { CandidateCompatibilityService } from './candidate-compatibility.service';
import {
  DeterministicScreenService,
  type DeterministicScreenSession,
  hasIncompleteHistoricalVerification,
  withOverlapEvidence,
} from './deterministic-screen.service';
import {
  compareBatchCandidates,
  contentVersionHash,
  describeOverlapEvidence,
  isOverlapCode,
  OverlapEvidence,
  PROVEN_HISTORICAL_DUPLICATE_PATTERN,
} from '../domain/overlap-acknowledgment';
import { evaluateFamilyCompliance } from '../domain/family-compliance.policy';
import {
  APPROVAL_CARRIED_FORWARD_EVENT,
  hasTrustedCandidateApproval,
  isApprovalValidAtRevision,
} from '../domain/candidate-approval-provenance';
import {
  candidateIdentityMetadata,
  CandidateIdentityConflictError,
} from '../domain/candidate-identity-metadata';
import {
  CandidateMediaEvent,
  CandidateMediaReadiness,
  CandidateMediaSlot,
  evaluateCandidateMedia,
  LiveMediaRights,
  invalidateMediaReviews,
  withLiveRights,
} from '../domain/candidate-media-plan';
import {
  audioIntentOf,
  isVoiceClipIntent,
} from '../domain/candidate-media-intent';
import {
  familyModalityOf,
  resolveMediaRequirements,
} from '../domain/media-requirements';
import { approvedPicturesOf } from '../domain/library-growth';
import { MediaRightsService } from '../../media-rights/application/media-rights.service';
import { SongLibraryService, questionSongs } from './song-library.service';
import { MediaLibraryService } from './media-library.service';
import {
  isTerminal,
  REVIEWABLE_PIPELINE_STATUSES,
} from '../domain/content-engine.constants';
import {
  type InboxEntry,
  type InboxSection,
  FIXED_OUTSIDE_THE_QUESTION,
  currentPublishFailure,
  inboxSection,
  retryCanSucceed,
  sortInbox,
} from '../domain/review-inbox';
import {
  type CheckingJob,
  SEARCH_REFUSALS,
  searchContradictionOf,
  searchNotFinished,
  searchRefusal,
} from '../domain/search-contradiction';
import {
  standingParkedFindings,
  statusAfterRescreen,
} from '../domain/parked-findings';

class ApprovalCasMiss extends Error {}

const COMPOSER_MEDIA_PROVIDER = 'akwaan-composer';

export type BulkApproveAndPublishItemResult =
  | {
      candidateId: string;
      status: 'approved';
      contentItemId: string;
    }
  | {
      candidateId: string;
      status: 'failed';
      errorCode: string;
      errorMessage: string;
      /** Set when the question moved on since the reviewer saw it. */
      currentRevision?: number;
    };

export interface BulkApproveAndPublishResult {
  results: BulkApproveAndPublishItemResult[];
  approvedCount: number;
  failedCount: number;
}

const IMMUTABLE_DRAFT_TARGET_KEYS = [
  'worldId',
  'worldKey',
  'scopeId',
  'scopeKey',
  'mechanicKey',
  'compatibleChallengeTypeIds',
  'status',
] as const;

const MATERIAL_DRAFT_KEYS = [
  'prompt',
  'answerPayload',
  'mechanicPayload',
  'media',
  'revealMedia',
] as const;

const NON_MATERIAL_DRAFT_KEYS = [
  'metadata',
  'isReusableAcrossSessions',
] as const;

type FactualOverrideCode =
  'ACCEPTED_WITH_EVIDENCE' | 'CLAIM_NOT_ANSWER_CRITICAL' | 'CLAIM_CORRECTED';

type PresentableCandidate = object & {
  _id?: unknown;
  jobId: string;
  status?: string;
  reviewRevision?: number;
  reviewStatus?: string;
  findings?: Array<{ code: string; severity: string; message: string }>;
  factualClaims?: string[];
  factVerification?: Record<string, unknown> | null;
  qualityEvaluation?: Record<string, unknown> | null;
  compatibilityEvaluation?: Record<string, unknown> | null;
  humanAssessment?: Record<string, unknown> | null;
  lastInvalidatedAssessments?: Record<string, unknown> | null;
  reviewDecision?: Record<string, unknown> | null;
  reviewEvents?: CandidateReviewEvent[];
  publishedContentItemId?: string | null;
  draft?: Record<string, unknown> | null;
  authoring?: unknown;
  mediaPlan?: Record<string, unknown>[] | null;
  mediaReviewRevision?: number | null;
  mediaEvents?: Record<string, unknown>[] | null;
};

/**
 * Marks the slots whose audio asks for a spoken line (`voiceClip: true`), the
 * only ones the fetch tool prepares clips for, so Admin's voice review takes
 * no other slot. Read-time only: it is never written to the candidate.
 */
const withVoiceClipMarks = (
  mediaPlan: Record<string, unknown>[] | null | undefined,
  authoring: unknown,
): Record<string, unknown>[] =>
  (mediaPlan ?? []).map((slot) => {
    const slotKey = typeof slot?.slotKey === 'string' ? slot.slotKey : '';
    const intent = slotKey ? audioIntentOf(authoring, slotKey) : null;
    return intent && isVoiceClipIntent(intent)
      ? { ...slot, voiceClip: true }
      : slot;
  });

/** The overlapping question as the reviewer must see it beside «مو مكرر». */
interface OverlapReferenceText {
  prompt: string | null;
  answer: string | null;
}

const overlapReferenceKey = (kind: string, id: string) => `${kind}:${id}`;

/** A short, human answer line for a draft or ContentItem answer payload. */
const answerLine = (payload: unknown): string | null => {
  const answer = payload as {
    mode?: string;
    options?: Array<{ id?: string; label?: { ar?: string } }>;
    correctOptionId?: string;
    correctValue?: number;
    unit?: { ar?: string } | string;
    acceptedAnswers?: unknown[];
  } | null;
  if (!answer || typeof answer !== 'object') return null;
  if (answer.mode === 'multiple_choice')
    return (
      answer.options?.find((o) => o.id === answer.correctOptionId)?.label?.ar ??
      null
    );
  if (answer.mode === 'closest' && Number.isFinite(answer.correctValue))
    return String(answer.correctValue);
  if (Array.isArray(answer.acceptedAnswers)) {
    const first = answer.acceptedAnswers.find(
      (entry): entry is string => typeof entry === 'string' && !!entry.trim(),
    );
    return first ?? null;
  }
  return null;
};

type PresentableJob = object & {
  _id?: unknown;
  mechanicKey: string;
  worldKey: string;
  scopeKey: string;
  status: string;
  cancellationRequested?: boolean;
  specVersion?: string | null;
  generationSpec?: unknown;
};

const canonicalJson = (value: unknown): string => {
  if (value === undefined || value === null) return 'null';
  if (typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((key) => record[key] !== undefined)
    .sort();
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`)
    .join(',')}}`;
};

const ODD_PIECE_MEDIA_FAILURE_LABELS: Record<string, string> = {
  ODD_PIECE_NO_MATCHING_PHOTO: 'ما لقينا صورة مطابقة للسيارة المطلوبة',
  MASK_AREA_TOO_SMALL: 'القطعة المطلوبة غير واضحة في الصورة',
  MASK_AREA_TOO_LARGE: 'منطقة التعديل أكبر من القطعة نفسها، فوقفنا قبل التعديل',
  ODD_PIECE_EDIT_REJECTED: 'الصورة المعدّلة طلع فيها شعار أو تشويه أو ما تغيّر شكل القطعة، حتى بعد إعادة المحاولة',
  IMAGE_EDIT_HTTP_ERROR: 'فشل تعديل الصورة عند المزوّد',
  IMAGE_EDIT_FAILED: 'فشل تعديل الصورة عند المزوّد',
  ODD_PIECE_PHOTO_CHECK_UNAVAILABLE: 'فحص الصورة غير مفعّل',
  IMAGE_TOO_LARGE: 'الصورة المعدّلة أكبر من الحد المسموح',
  BATCH_CAP_EXCEEDED: 'تعدّت الدفعة حد الصرف',
  MONTHLY_BUDGET_EXCEEDED: 'تعدّى المحرك ميزانية الشهر',
  ODD_PIECE_IMAGE_DIMENSIONS_MISMATCH: 'أبعاد الصورة المعدّلة ما تطابق الأصلية',
  SEGMENTATION_HTTP_ERROR: 'فشل تحديد القطعة عند المزوّد',
  SEGMENTATION_FAILED: 'فشل تحديد القطعة عند المزوّد',
  SEGMENTATION_TIMEOUT: 'انتهت مهلة تحديد القطعة عند المزوّد',
  IMAGE_EDIT_TIMEOUT: 'انتهت مهلة تعديل الصورة عند المزوّد',
  MEDIA_DISCOVERY_NO_CANDIDATES: 'ما لقينا صورة مطابقة للسيارة المطلوبة',
};

/** Short Saudi-neutral Arabic label for a failed Odd Piece media slot code. */
export function oddPieceMediaFailureLabel(
  failureReason?: string | null,
): string {
  const code = failureReason?.trim() ?? '';
  return ODD_PIECE_MEDIA_FAILURE_LABELS[code] ?? 'تجهيز الصورة فشل';
}

/** What a reviewer has to do about one media blocker, in the review language. */
const mediaBlockerLine = (finding: {
  code: string;
  slotKey: string;
  rightsStatus?: string;
}): string => {
  const action: Record<string, string> = {
    MEDIA_REQUIRED_SLOT_MISSING: 'ارفع صورة لهذه الخانة من قسم الوسائط.',
    MEDIA_REQUIRED_SLOT_UNRESOLVED:
      'لا توجد وسائط صالحة؛ ارفع صورة أو استبدلها من قسم الوسائط.',
    MEDIA_FETCH_PENDING: 'المقطع الجديد في الطريق؛ انتظره ثم اسمعه.',
    MEDIA_REVIEW_REQUIRED: 'اعتمد الوسائط أو ارفضها من قسم الوسائط.',
    MEDIA_REVIEW_REJECTED: 'الوسائط مرفوضة؛ استبدلها من قسم الوسائط.',
    MEDIA_REVIEW_STALE: 'قرار الوسائط يخص أصلًا آخر؛ راجع الوسائط الحالية.',
    MEDIA_DRAFT_MISMATCH:
      'الوسائط المعتمدة لا تطابق المسودة؛ أعد رفعها من قسم الوسائط.',
    MEDIA_RIGHTS_BLOCKED:
      'الحقوق محظورة: استبدل الوسائط أو صحّح سجل الحقوق بالأدلة.',
    MEDIA_RIGHTS_ACKNOWLEDGMENT_REQUIRED: `حالة الحقوق ${finding.rightsStatus ?? 'غير مُخلاة'}: أقرّ بالتحذير من قسم الوسائط (الإقرار لا يغيّر حالة الترخيص).`,
  };
  return `الوسائط (${finding.slotKey} · ${finding.code}): ${
    action[finding.code] ?? 'الوسائط المطلوبة غير جاهزة.'
  }`;
};

/** The value at a dot path inside a draft, or undefined. */
const draftValueAt = (
  draft: Record<string, unknown> | null | undefined,
  path: string,
): unknown => {
  let cursor: unknown = draft;
  for (const segment of path.split('.')) {
    if (!cursor || typeof cursor !== 'object' || Array.isArray(cursor)) {
      return undefined;
    }
    cursor = (cursor as Record<string, unknown>)[segment];
  }
  return cursor;
};

const compatibleDraftAnswerModesForChallengeAnswerMode = (
  challengeAnswerMode: string,
): readonly string[] => {
  switch (challengeAnswerMode) {
    case 'ryo':
    case 'multiple-choice':
    case 'multiple_choice':
      return ['multiple_choice'];
    case 'closest':
      return ['closest'];
    case 'match':
      return ['match'];
    case 'odd_piece':
    case 'odd-piece':
      return ['odd_piece'];
    case 'travel_call':
    case 'travel-call':
      return ['travel_call'];
    default:
      return [];
  }
};

// Lives in the domain, beside the contract rule it feeds; re-exported here
// because the screen must ask the same question and importing this service
// from it would close an import cycle.
export { familyModalityOf } from '../domain/media-requirements';

@Injectable()
export class ContentEngineReviewService {
  constructor(
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates: Model<EngineCandidateDocument>,
    @InjectModel(EngineJobDocument.name)
    private readonly jobs: Model<EngineJobDocument>,
    @InjectModel(EngineCostEntryDocument.name)
    private readonly ledger: Model<EngineCostEntryDocument>,
    @InjectModel(EngineDraftPublicationDocument.name)
    private readonly publications: Model<EngineDraftPublicationDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly screen: DeterministicScreenService,
    private readonly compatibility: CandidateCompatibilityService,
    private readonly contentItems: ContentItemService,
    private readonly worlds: WorldRepository,
    private readonly scopes: ScopeRepository,
    private readonly challengeTypes: ChallengeTypeRepository,
    @Optional() private readonly contexts?: AuthoringContextService,
    @Optional() private readonly mediaRights?: MediaRightsService,
    @Optional() private readonly library?: MediaLibraryService,
    @Optional() private readonly songs?: SongLibraryService,
  ) {}

  private readonly logger = new Logger(ContentEngineReviewService.name);

  /**
   * Keeps a published question's found pictures in the media library. Best
   * effort: the question is already published, so a failure here is logged
   * and nothing else.
   */
  private async growLibrary(
    candidate: EngineCandidateDocument,
    job: { worldKey: string; scopeKey: string; mechanicKey: string },
    actor: AuthenticatedUser,
  ): Promise<void> {
    if (!this.library) return;
    try {
      const [live] = await this.withLiveMediaRights([candidate]);
      for (const decision of approvedPicturesOf({
        candidateId: candidate.candidateId,
        worldKey: job.worldKey,
        scopeKey: job.scopeKey,
        mechanicKey: job.mechanicKey,
        authoring: live.authoring,
        draft: live.draft,
        mediaPlan: live.mediaPlan as unknown as CandidateMediaSlot[],
      })) {
        if (decision.status === 'eligible')
          await this.library.saveApproved(decision.picture, actor);
      }
    } catch (error) {
      this.logger.warn({
        event: 'engine_media_library_save_failed',
        candidateId: candidate.candidateId,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * The Scope's duplicate-screening corpus, exactly as initial screening gets
   * it (`ContentEngineOrchestratorService`): the complete EXEMPLARS.md — every
   * status, untargeted entries included — and the mechanic profile's retired
   * examples, resolved from the job's own canonical mechanic, World and Scope.
   * Never the APPROVED-only generation view. A corpus that cannot be loaded
   * fails the re-screen (as the jobs controller does) instead of silently
   * screening without it.
   */
  private screeningCorpus(job: {
    mechanicKey: string;
    worldKey: string;
    scopeKey: string;
  }): { exemplars?: string; mechanicProfile?: string } {
    if (!this.contexts) return {};
    try {
      const context = this.contexts.resolve(
        {
          mechanicKey: job.mechanicKey,
          worldKey: job.worldKey,
          scopeKey: job.scopeKey,
        },
        { quiet: true },
      );
      return {
        exemplars: context.historicalExemplars,
        mechanicProfile: context.mechanic,
      };
    } catch (error) {
      if (error instanceof AuthoringContextUnavailableError) {
        throw new ServiceUnavailableException({
          code: error.code,
          message: error.message,
        });
      }
      throw error;
    }
  }

  async list(query: ReviewCandidateQueryDto) {
    const jobFilter: FilterQuery<EngineJobDocument> = {};
    if (query.jobId) jobFilter._id = query.jobId;
    if (query.worldKey) jobFilter.worldKey = query.worldKey;
    if (query.scopeKey) jobFilter.scopeKey = query.scopeKey;
    const jobs = await this.jobs.find(jobFilter).lean().exec();
    const byId = new Map(jobs.map((job) => [String(job._id), job]));
    if (!byId.size) return [];

    const candidateFilter: FilterQuery<EngineCandidateDocument> = {
      jobId: { $in: [...byId.keys()] },
    };
    if (query.status) {
      candidateFilter[
        ['pending', 'approved', 'rejected'].includes(query.status)
          ? 'reviewStatus'
          : 'status'
      ] = query.status;
    }
    const rows = await this.candidates
      .find(candidateFilter)
      .sort({ updatedAt: -1 })
      .limit(200)
      .lean()
      .exec();
    const live = await this.withLiveMediaRights(rows);
    const overlapTexts = await this.overlapReferenceTexts(live);
    return live.map((candidate) =>
      this.present(candidate, byId.get(candidate.jobId), null, overlapTexts),
    );
  }

  /**
   * Every question waiting for the owner: undecided, or accepted and never
   * published. Unlike `list` it has no row limit, because a question missing
   * from here is a question nobody will ever see.
   */
  async inbox(query: { worldKey?: string; mechanicKey?: string }): Promise<{
    entries: InboxEntry[];
    counts: Record<InboxSection, number>;
  }> {
    const { rows, jobs } = await this.inboxRows(
      {},
      {
        ...(query.worldKey ? { worldKey: query.worldKey } : {}),
        ...(query.mechanicKey ? { mechanicKey: query.mechanicKey } : {}),
      },
    );
    const counts: Record<InboxSection, number> = {
      ready: 0,
      publish_failed: 0,
      needs_work: 0,
    };
    const entries = rows.map((candidate): InboxEntry => {
      const job = jobs.get(candidate.jobId)!;
      const section = inboxSection({
        reviewStatus: candidate.reviewStatus ?? 'pending',
        reviewRevision: candidate.reviewRevision ?? 0,
        quickReview: this.computeReviewEligibility(candidate, null, job)
          .quickReview,
        publishFailure: candidate.publishFailure,
      });
      counts[section] += 1;
      const { createdAt } = candidate as { createdAt?: Date | string };
      return {
        candidateId: candidate.candidateId,
        worldKey: job.worldKey,
        scopeKey: job.scopeKey,
        mechanicKey: job.mechanicKey,
        section,
        createdAt: createdAt ? new Date(createdAt).toISOString() : null,
      };
    });
    return { entries: sortInbox(entries), counts };
  }

  /** The cards for `ids`, in that order, without those already decided. */
  async inboxCards(ids: string[]) {
    const { rows, jobs } = await this.inboxRows({ candidateId: { $in: ids } });
    const overlapTexts = await this.overlapReferenceTexts(rows);
    const byId = new Map(rows.map((row) => [row.candidateId, row]));
    return [...new Set(ids)].flatMap((id) => {
      const row = byId.get(id);
      if (!row) return [];
      const failure = currentPublishFailure(
        row.publishFailure,
        row.reviewRevision ?? 0,
      );
      return [
        {
          ...this.present(row, jobs.get(row.jobId), null, overlapTexts),
          publishFailure: failure && {
            code: failure.code,
            message: failure.message,
            retry:
              retryCanSucceed(failure.code) ||
              (FIXED_OUTSIDE_THE_QUESTION.includes(failure.code) &&
                this.acceptableNow(row, jobs.get(row.jobId)!)) ||
              // A missing authoring profile is the server's fault.
              (AUTHORING_BLOCKERS as readonly string[]).includes(failure.code),
          },
        },
      ];
    });
  }

  /** Whether nothing the card can see still stands against accepting it. */
  private acceptableNow(row: EngineCandidateDocument, job: PresentableJob) {
    if (row.reviewStatus === 'approved')
      return this.mediaReadiness(row, job).ready;
    const { quickReview } = this.computeReviewEligibility(row, null, job);
    return quickReview.eligible || quickReview.eligibleWithMediaSteps;
  }

  private async inboxRows(
    candidateFilter: FilterQuery<EngineCandidateDocument>,
    jobFilter: FilterQuery<EngineJobDocument> = {},
  ) {
    const waiting = await this.candidates
      .find({
        ...candidateFilter,
        $or: [
          {
            reviewStatus: 'pending',
            publishedContentItemId: null,
            status: { $in: [...REVIEWABLE_PIPELINE_STATUSES] },
          },
          {
            reviewStatus: 'approved',
            'reviewDecision.readyPublicationAuthorized': true,
            'reviewEvents.action': { $ne: 'ready_published' },
          },
        ],
      })
      .lean()
      .exec();
    const named = await this.jobs
      .find({
        ...jobFilter,
        _id: { $in: [...new Set(waiting.map((row) => row.jobId))] },
      })
      .lean()
      .exec();
    // A batch still running has half-checked questions.
    const jobs = new Map(
      named
        .filter((job) => isTerminal(job.status))
        .map((job) => [String(job._id), job]),
    );
    const rows = await this.withLiveMediaRights(
      waiting.filter((row) => jobs.has(row.jobId)),
    );
    return { rows, jobs };
  }

  async detail(candidateId: string) {
    const candidate = await this.requireCandidate(candidateId);
    const job = await this.jobs.findById(candidate.jobId).lean().exec();
    let canonicalTarget: Record<string, unknown> | null = null;
    let targetResolutionError: string | null = null;
    let liveCompatibility: Record<string, unknown> | null =
      (candidate.compatibilityEvaluation as Record<string, unknown> | null) ??
      null;
    try {
      const refs = await this.references(candidate.jobId, candidate);
      canonicalTarget = {
        worldId: String(refs.scope.worldId),
        worldKey: refs.job.worldKey,
        scopeId: String(refs.scope._id),
        scopeKey: refs.job.scopeKey,
        scopeName: refs.compatibility.scope.name,
        challengeTypeId: String(refs.challengeType._id),
        mechanicKey: refs.job.mechanicKey,
        challengeTypeName: refs.compatibility.challengeType.name,
        challengeAnswerMode: refs.compatibility.challengeType.answerMode,
      };
      if (candidate.draft) {
        liveCompatibility = this.compatibility.evaluate({
          mechanicKey: refs.job.mechanicKey,
          draft: this.storedDraft(candidate.draft),
          references: refs.compatibility,
        }) as unknown as Record<string, unknown>;
      }
    } catch (error) {
      // Missing canonical references or broken provenance are rendered as an
      // explicit null target plus diagnostic message; approval and canonical
      // creation fail closed with the precise error.
      targetResolutionError =
        error instanceof Error
          ? error.message
          : 'Failed to resolve canonical target';
    }
    const [withRights] = await this.withLiveMediaRights([candidate]);
    const hydratedCandidate: PresentableCandidate = {
      ...withRights,
      compatibilityEvaluation: liveCompatibility,
    };
    const overlapTexts = await this.overlapReferenceTexts([hydratedCandidate]);
    return {
      ...this.present(
        hydratedCandidate,
        job ?? undefined,
        targetResolutionError,
        overlapTexts,
      ),
      canonicalTarget,
      targetResolutionError,
    };
  }

  async spending(jobId: string) {
    const job = await this.jobs.findById(jobId).lean().exec();
    if (!job) throw new NotFoundException('Content Engine job not found');
    const entries = await this.ledger
      .find({ jobId })
      .sort({ createdAt: 1 })
      .lean();
    const byStage = new Map<
      string,
      {
        reservedMicros: number;
        actualMicros: number;
        calls: number;
        unknownUsage: number;
      }
    >();
    for (const entry of entries) {
      const row = byStage.get(entry.stage) ?? {
        reservedMicros: 0,
        actualMicros: 0,
        calls: 0,
        unknownUsage: 0,
      };
      row.reservedMicros += entry.reservedMicros;
      row.actualMicros += entry.actualMicros ?? entry.reservedMicros;
      row.calls += 1;
      if (!entry.usageKnown) row.unknownUsage += 1;
      byStage.set(entry.stage, row);
    }
    const stages = [...byStage.entries()].map(([stage, row]) => ({
      stage,
      ...row,
    }));
    // Totals come from the ledger rows already aggregated above, not from
    // `job.spentMicros` — nothing increments that field, so reading it reported
    // zero spend for every job that had actually run.
    const spentMicros = stages.reduce(
      (total, row) => total + row.actualMicros,
      0,
    );
    const reservedMicros = stages.reduce(
      (total, row) => total + row.reservedMicros,
      0,
    );
    return {
      jobId,
      spentMicros,
      reservedMicros,
      spentSar: spentMicros / 1_000_000,
      reservedSar: reservedMicros / 1_000_000,
      stages,
    };
  }

  async edit(
    candidateId: string,
    dto: CandidateEditDto,
    actor: AuthenticatedUser,
  ) {
    const current = await this.requireCandidate(candidateId);
    this.assertNotPublished(current);
    const explanation = dto.explanation?.trim() ?? '';
    if (!explanation) {
      throw new BadRequestException({
        code: 'EDIT_EXPLANATION_REQUIRED',
        message: 'Human edit requires a non-empty explanation',
      });
    }
    if (
      !dto.draft ||
      typeof dto.draft !== 'object' ||
      Array.isArray(dto.draft)
    ) {
      throw new BadRequestException({
        code: 'CANDIDATE_EDIT_INVALID',
        message: 'Candidate draft must be a JSON object',
      });
    }

    const references = await this.references(current.jobId, current);
    this.assertTargetNotRetargeted(dto.draft, references);
    const sanitizedDraft = this.stripTargetFields(dto.draft);
    this.assertIdentityMetadata(sanitizedDraft, current.authoring);
    const normalizedClaims = (
      Array.isArray(dto.factualClaims) ? dto.factualClaims : []
    )
      .map((claim) => (typeof claim === 'string' ? claim.trim() : ''))
      .filter(Boolean);

    await this.validateEditedDraft(
      sanitizedDraft,
      (current.draft as Record<string, unknown> | null) ?? null,
      references,
    );
    const mediaEdit = this.governedMediaEdit(
      current,
      sanitizedDraft,
      references.job,
    );

    const editDiff = this.classifyEditChange(
      (current.draft as Record<string, unknown> | null) ?? null,
      sanitizedDraft,
      current.factualClaims ?? [],
      normalizedClaims,
    );

    const corpus = this.screeningCorpus(references.job);
    const editSession = this.screen.createSession?.({
      worldKey: references.job.worldKey,
      scopeKey: references.job.scopeKey,
      ...corpus,
    });
    if (typeof this.screen.loadHistoricalScope === 'function') {
      await this.screen.loadHistoricalScope(
        {
          worldKey: references.job.worldKey,
          scopeKey: references.job.scopeKey,
        },
        editSession,
      );
    }
    await this.readPublishedAnimals(references.job, editSession);
    this.screen.beginBatch?.(
      corpus.exemplars,
      corpus.mechanicProfile,
      editSession ? { session: editSession } : undefined,
    );
    // The model's `stepsFromMin` describes the draft the model wrote. Once a
    // human edits the numbers that claim is void, so it is dropped rather than
    // used to block the editor — and `CLOSEST_SLIDER_TARGET_STEP_INVALID`
    // still checks reachability against the edited draft itself, which is the
    // authority either way. The prose rationale is kept: it is why the item
    // exists, and an edit does not change that.
    const priorAuthoring = (current.authoring ?? null) as Record<
      string,
      unknown
    > | null;
    const retainedAuthoring = priorAuthoring
      ? Object.fromEntries(
          Object.entries(priorAuthoring).filter(
            ([key]) => key !== 'stepsFromMin',
          ),
        )
      : null;
    const assignedFamilyKey = (
      retainedAuthoring as { assignedSlot?: { familyKey?: string } } | undefined
    )?.assignedSlot?.familyKey;
    const priorCompliance = (
      retainedAuthoring as
        | {
            familyCompliance?: {
              reassignedFamilyKey?: string;
              effectiveFamilyKey?: string;
            };
          }
        | undefined
    )?.familyCompliance;
    const reassignedFamilyKey = (
      priorCompliance?.reassignedFamilyKey ??
      priorCompliance?.effectiveFamilyKey ??
      ''
    ).trim();
    const evaluatedCompliance = assignedFamilyKey
      ? evaluateFamilyCompliance({
          assignedFamilyKey: reassignedFamilyKey || assignedFamilyKey,
          draft: sanitizedDraft,
          authoring: retainedAuthoring,
        })
      : null;
    const freshCompliance = evaluatedCompliance
      ? {
          ...evaluatedCompliance,
          assignedFamilyKey: assignedFamilyKey!,
          ...(reassignedFamilyKey
            ? {
                reassignedFamilyKey,
                effectiveFamilyKey: reassignedFamilyKey,
              }
            : {}),
        }
      : null;
    const updatedAuthoring = retainedAuthoring
      ? {
          ...retainedAuthoring,
          familyCompliance: freshCompliance,
        }
      : null;
    const screeningAuthoring = freshCompliance
      ? updatedAuthoring
      : retainedAuthoring;
    const screened = this.screen.screen(sanitizedDraft, screeningAuthoring, {
      candidateId,
      scopeKey: references.job.scopeKey,
      worldKey: references.job.worldKey,
      mechanicKey: references.job.mechanicKey,
      session: editSession,
    });
    this.mergeFindings(
      screened.findings,
      await this.revalidateBatchFindings(
        current,
        sanitizedDraft,
        screeningAuthoring,
        references.job,
      ),
    );
    // A material edit asks a different question, so what its media stage found
    // is withdrawn with it; the media gate still asks for the picture.
    if (!editDiff.materialChange) {
      this.mergeFindings(screened.findings, standingParkedFindings(current));
    }
    screened.passed = !screened.findings.some(
      (finding) => finding.severity === 'blocking',
    );
    const compatibility = this.compatibility.evaluate({
      mechanicKey: references.job.mechanicKey,
      draft: sanitizedDraft,
      references: references.compatibility,
    });
    const nextRevision = dto.expectedRevision + 1;

    if (!editDiff.materialChange) {
      const priorAssessment = current.humanAssessment as Record<
        string,
        unknown
      > | null;
      const carriedAssessment =
        priorAssessment &&
        typeof priorAssessment.assessedRevision === 'number' &&
        priorAssessment.assessedRevision <= current.reviewRevision
          ? {
              ...priorAssessment,
              assessedRevision: nextRevision,
              previousAssessedRevision: priorAssessment.assessedRevision,
            }
          : priorAssessment;

      // Human approval is "last and authoritative" (§30.2). Any edit performed
      // AFTER an approval (even non-material metadata) voids that approval so an
      // unreviewed modification cannot be published directly to canonical DRAFT.
      // However, human assessment (factual verification, rubric) is safely preserved
      // and advances its assessedRevision.
      const previousApprovalVoided = current.reviewStatus === 'approved';
      const nextReviewStatus = previousApprovalVoided
        ? 'pending'
        : (current.reviewStatus ?? 'pending');
      const nextReviewDecision = previousApprovalVoided
        ? null
        : (current.reviewDecision ?? null);

      const updated = await this.candidates
        .findOneAndUpdate(
          {
            candidateId,
            reviewRevision: dto.expectedRevision,
            publishedContentItemId: null,
            ...mediaEdit.filter,
          },
          {
            $set: {
              draft: sanitizedDraft,
              authoring: updatedAuthoring,
              factualClaims: normalizedClaims,
              findings: screened.findings,
              compatibilityEvaluation: compatibility,
              status: statusAfterRescreen(
                current,
                screened.passed,
                compatibility,
              ),
              humanAssessment: carriedAssessment,
              reviewStatus: nextReviewStatus,
              reviewDecision: nextReviewDecision,
            },
            $inc: { reviewRevision: 1 },
            $push: {
              reviewEvents: this.event('edited', actor, nextRevision, {
                explanation,
                details: {
                  materialChange: false,
                  assessmentsInvalidated: false,
                  changedFields: editDiff.changedFields,
                  previousApprovalVoided,
                },
              }),
            },
          },
          { returnDocument: 'after', runValidators: true },
        )
        .lean()
        .exec();
      if (!updated) await this.throwCas(candidateId, dto.expectedRevision);
      return this.detail(candidateId);
    }

    const hadPriorAssessments = Boolean(
      current.factVerification ||
      current.qualityEvaluation ||
      current.humanAssessment ||
      current.reviewDecision,
    );
    const invalidatedSnapshot = hadPriorAssessments
      ? {
          invalidatedAtRevision: nextRevision,
          previousRevision: current.reviewRevision ?? 0,
          invalidatedBy: actor.id,
          invalidatedByEmail: actor.email,
          invalidatedAt: new Date(),
          reason: explanation,
          changedFields: editDiff.changedFields,
          factVerification: current.factVerification ?? null,
          qualityEvaluation: current.qualityEvaluation ?? null,
          humanAssessment: current.humanAssessment ?? null,
          reviewDecision: current.reviewDecision ?? null,
        }
      : (current.lastInvalidatedAssessments ?? null);

    const eventsToPush: CandidateReviewEvent[] = [
      this.event('edited', actor, nextRevision, {
        explanation,
        details: {
          materialChange: true,
          assessmentsInvalidated: true,
          changedFields: editDiff.changedFields,
          preservedPriorAssessments: hadPriorAssessments,
        },
      }),
    ];
    if (hadPriorAssessments) {
      eventsToPush.push(
        this.event('assessment_invalidated', actor, nextRevision, {
          explanation,
          details: {
            previousRevision: current.reviewRevision ?? 0,
            changedFields: editDiff.changedFields,
            previousFactVerificationState:
              (current.factVerification as { state?: string } | null)?.state ??
              null,
            previousQualityRecommendation:
              (
                current.qualityEvaluation as {
                  recommendation?: string;
                } | null
              )?.recommendation ?? null,
            previousHumanFactualState:
              (current.humanAssessment as { factualState?: string } | null)
                ?.factualState ?? null,
            previousAssessedRevision:
              (current.humanAssessment as { assessedRevision?: number } | null)
                ?.assessedRevision ?? null,
            previousReviewStatus: current.reviewStatus ?? 'pending',
          },
        }),
      );
    }

    // A material change can alter what the question needs its image to show,
    // so media decisions made against the old question are withdrawn.
    const mediaInvalidation = mediaEdit.governed
      ? invalidateMediaReviews({
          mediaPlan: (current.mediaPlan ??
            []) as unknown as CandidateMediaSlot[],
          mediaReviewRevision: current.mediaReviewRevision ?? 0,
        })
      : null;
    const mediaInvalidationEvent: CandidateMediaEvent | null = mediaInvalidation
      ? {
          action: 'media_reviews_invalidated',
          slotKeys: mediaInvalidation.invalidated.map((entry) => entry.slotKey),
          actorId: actor.id,
          actorEmail: actor.email,
          occurredAt: new Date(),
          mediaReviewRevision: mediaInvalidation.mediaReviewRevision,
          reviewRevision: nextRevision,
          details: {
            reason: 'MATERIAL_QUESTION_EDIT',
            changedFields: editDiff.changedFields,
            invalidatedReviews: mediaInvalidation.invalidated,
          },
        }
      : null;

    const updated = await this.candidates
      .findOneAndUpdate(
        {
          candidateId,
          reviewRevision: dto.expectedRevision,
          publishedContentItemId: null,
          ...mediaEdit.filter,
        },
        {
          $set: {
            ...(mediaInvalidation
              ? {
                  mediaPlan: mediaInvalidation.mediaPlan,
                  mediaReviewRevision: mediaInvalidation.mediaReviewRevision,
                }
              : {}),
            draft: sanitizedDraft,
            authoring: updatedAuthoring,
            factualClaims: normalizedClaims,
            findings: screened.findings,
            compatibilityEvaluation: compatibility,
            status: screened.passed ? 'awaiting_review' : 'screened_reject',
            factVerification: null,
            qualityEvaluation: null,
            humanAssessment: null,
            lastInvalidatedAssessments: invalidatedSnapshot,
            reviewStatus: 'pending',
            reviewDecision: null,
          },
          $inc: { reviewRevision: 1 },
          $push: {
            reviewEvents:
              eventsToPush.length === 1
                ? eventsToPush[0]
                : { $each: eventsToPush },
            ...(mediaInvalidationEvent
              ? { mediaEvents: mediaInvalidationEvent }
              : {}),
          },
        },
        { returnDocument: 'after', runValidators: true },
      )
      .lean()
      .exec();
    if (!updated) await this.throwCas(candidateId, dto.expectedRevision);
    return this.detail(candidateId);
  }

  async assess(
    candidateId: string,
    dto: CandidateAssessmentDto,
    actor: AuthenticatedUser,
  ) {
    const current = await this.requireCandidate(candidateId);
    this.assertNotPublished(current);

    const factualExplanation = dto.factualExplanation?.trim() ?? '';
    const qualityExplanation = dto.quality?.explanation?.trim() ?? '';
    if (!factualExplanation || !qualityExplanation) {
      throw new BadRequestException({
        code: 'ASSESSMENT_EXPLANATION_REQUIRED',
        message:
          'Human assessment requires non-empty factual and quality explanations',
      });
    }

    const hasFactualClaims = (current.factualClaims ?? []).length > 0;
    const autoFactState =
      (current.factVerification as { state?: string } | null)?.state ?? null;
    const isAutoContradicted =
      autoFactState === 'CONTRADICTED' || current.status === 'fact_blocked';

    // Audit A: Contradicted automated verification cannot be silently turned into SUPPORTED
    if (dto.factualState === 'SUPPORTED' && isAutoContradicted) {
      throw new BadRequestException({
        code: 'CONTRADICTED_CANNOT_BE_MARKED_SUPPORTED',
        message:
          'Candidate has contradictory automated factual verification; it cannot be marked SUPPORTED directly. Edit the candidate to correct the claim, or assess as CONTRADICTED with claim-associated evidence for an explicit exceptional approval override.',
      });
    }

    const claims = current.factualClaims ?? [];
    const normalizedEvidence = (Array.isArray(dto.evidence) ? dto.evidence : [])
      .map((item) => {
        let claimIndex =
          typeof item?.claimIndex === 'number' ? item.claimIndex : undefined;
        let claimText =
          typeof item?.claimText === 'string'
            ? item.claimText.trim()
            : undefined;
        if (claimIndex === undefined && claims.length === 1) {
          claimIndex = 0;
          claimText = claims[0];
        }
        return {
          url: typeof item?.url === 'string' ? item.url.trim() : '',
          ...(claimIndex !== undefined ? { claimIndex } : {}),
          ...(claimText ? { claimText } : {}),
          ...(item?.title?.trim() ? { title: item.title.trim() } : {}),
          ...(item?.note?.trim() ? { note: item.note.trim() } : {}),
        };
      })
      .filter((item) => Boolean(item.url));

    for (const item of normalizedEvidence) {
      let parsed: URL;
      try {
        parsed = new URL(item.url);
      } catch {
        throw new BadRequestException({
          code: 'INVALID_EVIDENCE_URL',
          message: `Evidence URL "${item.url}" is not a valid URL`,
        });
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new BadRequestException({
          code: 'INVALID_EVIDENCE_URL',
          message: `Evidence URL "${item.url}" must use http or https`,
        });
      }

      if (item.claimIndex !== undefined) {
        if (
          claims.length === 0 ||
          item.claimIndex < 0 ||
          item.claimIndex >= claims.length
        ) {
          throw new BadRequestException({
            code: 'EVIDENCE_CLAIM_INDEX_INVALID',
            message: `Evidence claimIndex ${item.claimIndex} is out of bounds for candidate factual claims (total claims: ${claims.length})`,
          });
        }
      }

      if (item.claimText && claims.length > 0) {
        const matchesAny = claims.some(
          (c) => c.includes(item.claimText!) || item.claimText!.includes(c),
        );
        if (!matchesAny) {
          throw new BadRequestException({
            code: 'EVIDENCE_CLAIM_TEXT_MISMATCH',
            message: `Evidence claimText "${item.claimText}" does not match any candidate factual claims`,
          });
        }
      }

      // To prevent unrelated or bare URLs from being treated as proof for contradicted claims:
      if (dto.factualState === 'CONTRADICTED' || isAutoContradicted) {
        const explanationLength =
          `${item.title ?? ''} ${item.note ?? ''}`.trim().length;
        if (explanationLength < 10) {
          throw new BadRequestException({
            code: 'EVIDENCE_EXPLANATION_REQUIRED',
            message:
              'Evidence for contradicted claims must include an explanatory title or note (at least 10 characters) detailing how it addresses the claim',
          });
        }
        if (
          claims.length > 1 &&
          item.claimIndex === undefined &&
          !item.claimText
        ) {
          throw new BadRequestException({
            code: 'EVIDENCE_CLAIM_ASSOCIATION_REQUIRED',
            message:
              'Evidence for contradicted claims must be associated with a specific factual claim via claimIndex or claimText',
          });
        }
      }
    }

    if (
      dto.factualState === 'SUPPORTED' &&
      (current.status === 'fact_blocked' ||
        (hasFactualClaims && autoFactState !== 'SUPPORTED')) &&
      normalizedEvidence.length === 0
    ) {
      throw new BadRequestException({
        code: 'SUPPORTED_ASSESSMENT_REQUIRES_EVIDENCE',
        message:
          'Marking factual claims as SUPPORTED when automated verification is not SUPPORTED requires at least one evidence source URL',
      });
    }

    const nextRevision = dto.expectedRevision + 1;
    const assessment = {
      factualState: dto.factualState,
      factualExplanation,
      evidence: normalizedEvidence,
      quality: {
        ...dto.quality,
        explanation: qualityExplanation,
      },
      assessedRevision: nextRevision,
      reviewerId: actor.id,
      reviewerEmail: actor.email,
      assessedAt: new Date(),
    };
    const nextPipelineStatus =
      current.status === 'fact_blocked' &&
      normalizedEvidence.length > 0 &&
      !current.findings?.some((finding) => finding.severity === 'blocking')
        ? 'awaiting_review'
        : current.status;

    const updated = await this.candidates
      .findOneAndUpdate(
        {
          candidateId,
          reviewRevision: dto.expectedRevision,
          publishedContentItemId: null,
        },
        {
          $set: {
            status: nextPipelineStatus,
            humanAssessment: assessment,
            reviewStatus: 'pending',
            reviewDecision: null,
          },
          $inc: { reviewRevision: 1 },
          $push: {
            reviewEvents: this.event('assessed', actor, nextRevision, {
              explanation: factualExplanation,
              details: {
                factualState: dto.factualState,
                evidenceCount: normalizedEvidence.length,
                quality: assessment.quality,
                pipelineStatusTransition:
                  nextPipelineStatus !== current.status
                    ? { from: current.status, to: nextPipelineStatus }
                    : null,
              },
            }),
          },
        },
        { returnDocument: 'after', runValidators: true },
      )
      .lean()
      .exec();
    if (!updated) await this.throwCas(candidateId, dto.expectedRevision);
    return this.detail(candidateId);
  }

  async approve(
    candidateId: string,
    dto: CandidateApprovalDto,
    actor: AuthenticatedUser,
  ) {
    const current = await this.requireCandidate(candidateId);
    if (current.reviewRevision !== dto.expectedRevision)
      await this.throwCas(candidateId, dto.expectedRevision);
    this.assertIdentityMetadata(current.draft ?? {}, current.authoring);
    const explanation = dto.explanation?.trim() ?? '';
    const directReview = dto.assessmentBasis === 'HUMAN_DIRECT_REVIEW';
    // «مو مكرر» (owner, 2026-12-04): a quick approval may carry overlap
    // acknowledgments — the reviewer saw the overlapping question and says it
    // is not a repeat. Only acknowledgeable evidence qualifies (see
    // `quickReviewReasons`' `overlapAside`), and the fresh gate inside the
    // transaction still decides, exactly as on the detailed path.
    const notDuplicate =
      directReview && Boolean(dto.overlapAcknowledgments?.length);
    if (
      directReview &&
      (dto.factualOverrideCode ||
        dto.factualOverrideExplanation ||
        dto.reassignedFamilyKey)
    ) {
      throw new BadRequestException(
        'Exceptional decisions require detailed review',
      );
    }
    if (!directReview && !explanation) {
      throw new BadRequestException({
        code: 'APPROVAL_EXPLANATION_REQUIRED',
        message: 'Human approval requires a non-empty explanation',
      });
    }
    if (directReview) {
      const refs = await this.references(current.jobId, current);
      this.assertSearchSeen(current, refs.job, dto.searchContradictionShown);
      this.assertQuickReview(current, refs.job, { overlapAside: notDuplicate });
      await this.canonicalDto(current);
    } else {
      this.assertApprovable(current, dto);
    }
    const liveCompatibility =
      await this.assertCanonicalCompatibilityForApproval(current);
    const references = await this.references(current.jobId, current);
    if (
      references.job.mechanicKey === 'marhala' &&
      !isMarhalaDifficulty(
        (
          current.draft?.mechanicPayload as
            { marhalaDifficulty?: unknown } | undefined
        )?.marhalaDifficulty,
      )
    ) {
      throw new ConflictException({
        code: 'MARHALA_DIFFICULTY_REQUIRED',
        message: 'بند الصعوبة ناقص أو غير صالح.',
      });
    }
    const approvalMedia = await this.assertMediaReady(current, references.job);
    const corpus = this.screeningCorpus(references.job);
    const scopeId = references.scope._id;
    const fences = this.connection.model<EngineInventoryFence>(
      EngineInventoryFence.name,
    );
    try {
      await fences
        .updateOne(
          { _id: scopeId },
          { $setOnInsert: { revision: 0 } },
          { upsert: true },
        )
        .exec();
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
    }

    const assessment = (directReview ? {} : current.humanAssessment) as {
      factualState?: string;
      assessedRevision?: number;
      evidence?: Array<{
        url?: string;
        title?: string;
        note?: string;
        claimIndex?: number;
        claimText?: string;
      }>;
    };
    const overrideCode = dto.factualOverrideCode ?? null;
    const overrideExplanation = dto.factualOverrideExplanation?.trim() ?? null;
    const submittedAcknowledgments: ReadonlySet<string> = new Set(
      (dto.overlapAcknowledgments ?? []).map((ack) => ack.fingerprint),
    );
    const nextRevision = dto.expectedRevision + 1;
    const autoFactState =
      (current.factVerification as { state?: string } | null)?.state ?? null;
    const isAutoContradicted =
      autoFactState === 'CONTRADICTED' || current.status === 'fact_blocked';
    const contradictionOverridden =
      isAutoContradicted ||
      assessment.factualState === 'CONTRADICTED' ||
      searchContradictionOf(current) !== null;

    const hasUnverifiedFamily = current.findings?.some(
      (f) => f.code === 'FAMILY_COMPLIANCE_UNVERIFIED',
    );
    const assignedFamilyKey = (
      current.authoring as { assignedSlot?: { familyKey?: string } } | undefined
    )?.assignedSlot?.familyKey;
    const priorReassignedFamilyKey = (
      (
        current.authoring as
          | {
              familyCompliance?: {
                reassignedFamilyKey?: string;
                effectiveFamilyKey?: string;
              };
            }
          | undefined
      )?.familyCompliance?.reassignedFamilyKey ??
      (
        current.authoring as
          | {
              familyCompliance?: {
                reassignedFamilyKey?: string;
                effectiveFamilyKey?: string;
              };
            }
          | undefined
      )?.familyCompliance?.effectiveFamilyKey ??
      ''
    ).trim();
    const reassignedFamilyKey =
      dto.reassignedFamilyKey?.trim() || priorReassignedFamilyKey || undefined;

    const familyComplianceResolution =
      (hasUnverifiedFamily || Boolean(reassignedFamilyKey)) && assignedFamilyKey
        ? {
            resolvedByReviewer: true,
            assignedFamilyKey,
            ...(reassignedFamilyKey
              ? {
                  reassignedFamilyKey,
                  effectiveFamilyKey: reassignedFamilyKey,
                }
              : {}),
            reviewerExplanation: explanation,
            resolvedAt: new Date(),
          }
        : null;

    const decision = {
      decision: 'approved',
      explanation,
      ...(dto.readyPublicationAuthorized === true
        ? { readyPublicationAuthorized: true }
        : {}),
      factualOverrideCode: overrideCode,
      factualOverrideExplanation: overrideExplanation,
      exceptionalOverride: Boolean(overrideCode),
      factualStateAtApproval: directReview
        ? null
        : (assessment.factualState ?? 'SUPPORTED'),
      ...(directReview
        ? {
            assessmentBasis: 'HUMAN_DIRECT_REVIEW',
            originalQualityEvaluation: current.qualityEvaluation ?? null,
          }
        : {}),
      automatedContradictionOverridden: contradictionOverridden,
      familyComplianceResolution,
      originalFactVerification: current.factVerification ?? null,
      assessedRevision: assessment.assessedRevision ?? current.reviewRevision,
      reviewerId: actor.id,
      reviewerEmail: actor.email,
      decidedAt: new Date(),
      revision: nextRevision,
    };

    const resolvedAuthoring =
      familyComplianceResolution && current.authoring
        ? {
            ...current.authoring,
            familyCompliance: {
              ...(current.authoring.familyCompliance &&
              typeof current.authoring.familyCompliance === 'object'
                ? (current.authoring.familyCompliance as Record<
                    string,
                    unknown
                  >)
                : {}),
              assignedFamilyKey,
              ...(reassignedFamilyKey
                ? {
                    reassignedFamilyKey,
                    effectiveFamilyKey: reassignedFamilyKey,
                  }
                : {}),
              isCompliant: true,
              verificationMethod: 'manual_review',
              resolvedByReviewerId: actor.id,
            },
          }
        : null;

    const mongoSession = await this.connection.startSession();
    try {
      await mongoSession.withTransaction(
        async () => {
          const fresh = await this.candidates
            .findOne({ candidateId })
            .session(mongoSession)
            .lean()
            .exec();
          if (!fresh)
            throw new NotFoundException('Content Engine candidate not found');
          if (fresh.reviewRevision !== dto.expectedRevision) {
            throw new ConflictException({
              message: 'Candidate changed; reload before reviewing',
              expectedRevision: dto.expectedRevision,
              currentRevision: fresh.reviewRevision,
            });
          }
          if (fresh.jobId !== current.jobId) {
            throw new ConflictException(
              'Candidate changed; reload before reviewing',
            );
          }
          this.assertIdentityMetadata(fresh.draft ?? {}, fresh.authoring);
          const job = await this.jobs
            .findById(fresh.jobId)
            .session(mongoSession)
            .lean()
            .exec();
          if (
            !job ||
            job.worldKey !== references.job.worldKey ||
            job.scopeKey !== references.job.scopeKey ||
            job.mechanicKey !== references.job.mechanicKey
          ) {
            throw new ConflictException(
              'Candidate target changed; reload before reviewing',
            );
          }
          this.assertSearchSeen(fresh, job, dto.searchContradictionShown);
          if (directReview) {
            this.assertQuickReview(fresh, job, {
              overlapAside: notDuplicate,
            });
            if (
              JSON.stringify([
                fresh.factVerification,
                fresh.qualityEvaluation,
              ]) !==
              JSON.stringify([
                current.factVerification,
                current.qualityEvaluation,
              ])
            ) {
              throw new ConflictException(
                'Automated findings changed; reload before reviewing',
              );
            }
          } else {
            this.assertApprovable(fresh, dto);
          }
          const target = await resolveHistoricalTarget(
            this.connection.model<World>(World.name),
            this.connection.model<Scope>(Scope.name),
            job.worldKey,
            job.scopeKey,
            mongoSession,
          );
          if (!target || String(target.scope._id) !== String(scopeId))
            throw new ConflictException(
              'Historical target missing, ambiguous, or changed',
            );
          const fenced = await fences
            .updateOne(
              { _id: scopeId },
              { $inc: { revision: 1 } },
              { session: mongoSession },
            )
            .exec();
          if (fenced.matchedCount !== 1)
            throw new ConflictException('Inventory fence missing');
          const screeningSession = this.screen.createSession({
            worldKey: job.worldKey,
            scopeKey: job.scopeKey,
            ...corpus,
          });
          const inventory = await this.screen.loadHistoricalScope(
            { worldKey: job.worldKey, scopeKey: job.scopeKey, mongoSession },
            screeningSession,
          );
          await this.readPublishedAnimals(job, screeningSession);
          if (inventory.status !== 'COMPLETE')
            throw new ConflictException({
              code: 'HISTORICAL_VERIFICATION_INCOMPLETE',
              message: 'Historical inventory is incomplete',
            });
          const freshDraft = this.storedDraft(fresh.draft ?? {});
          const screened = this.screen.screen(freshDraft, fresh.authoring, {
            candidateId,
            worldKey: job.worldKey,
            scopeKey: job.scopeKey,
            mechanicKey: job.mechanicKey,
            session: screeningSession,
          });
          if (directReview) this.assertFreshScreening(screened);
          // R4-A: fresh evidence, derived inside this snapshot, decides what the
          // reviewer must have acknowledged; the submission is only compared.
          const gate = this.overlapGate(
            this.mergeFindings(
              [...screened.findings],
              await this.revalidateBatchFindings(
                fresh,
                freshDraft,
                fresh.authoring,
                job,
                mongoSession,
              ),
            ),
          );
          this.assertOverlapGate(gate, submittedAcknowledgments, 'approval');
          const overlapAcknowledgments = gate.required.map((evidence) => ({
            ...evidence,
            reference: { ...evidence.reference },
            acknowledgedRevision: dto.expectedRevision,
          }));
          const updated = await this.candidates
            .findOneAndUpdate(
              {
                candidateId,
                reviewRevision: dto.expectedRevision,
                ...(directReview ? { reviewStatus: 'pending' } : {}),
                publishedContentItemId: null,
                ...this.mediaCasFilter(approvalMedia),
              },
              {
                $set: {
                  reviewStatus: 'approved',
                  findings: this.refreshHistoricalReviewFindings(
                    fresh.findings ?? [],
                    screened.findings,
                  ),
                  reviewDecision: {
                    ...decision,
                    ...(dto.favourite === true ? { favourite: true } : {}),
                    overlapAcknowledgments,
                    // R4-C: what this human approval verified, so a later
                    // automated re-screen can prove nothing changed.
                    approvedEvidence: {
                      contentHash: contentVersionHash(
                        freshDraft,
                        this.assertIdentityMetadata(
                          freshDraft,
                          resolvedAuthoring ?? fresh.authoring,
                          decision,
                        ),
                      ),
                      target: {
                        worldKey: job.worldKey,
                        scopeKey: job.scopeKey,
                        mechanicKey: job.mechanicKey,
                        scopeId: String(scopeId),
                      },
                    },
                  },
                  ...(liveCompatibility
                    ? { compatibilityEvaluation: liveCompatibility }
                    : {}),
                  ...(resolvedAuthoring
                    ? { authoring: resolvedAuthoring }
                    : {}),
                },
                $inc: { reviewRevision: 1 },
                $push: {
                  reviewEvents: (() => {
                    const approvedEvent = this.event(
                      'approved',
                      actor,
                      nextRevision,
                      {
                        explanation,
                        details: {
                          ...(dto.readyPublicationAuthorized === true
                            ? { readyPublicationAuthorized: true }
                            : {}),
                          factualOverrideCode: overrideCode,
                          factualOverrideExplanation: overrideExplanation,
                          exceptionalOverride: Boolean(overrideCode),
                          factualStateAtApproval: directReview
                            ? null
                            : (assessment.factualState ?? 'SUPPORTED'),
                          ...(directReview
                            ? {
                                assessmentBasis: 'HUMAN_DIRECT_REVIEW',
                                originalQualityEvaluation:
                                  current.qualityEvaluation ?? null,
                                originalFactVerification:
                                  current.factVerification ?? null,
                              }
                            : {}),
                          automatedContradictionOverridden:
                            contradictionOverridden,
                          originalFactVerificationState: autoFactState,
                          overlapAcknowledgments: overlapAcknowledgments.map(
                            (ack) => ack.fingerprint,
                          ),
                          evidenceCount: Array.isArray(assessment.evidence)
                            ? assessment.evidence.length
                            : 0,
                          claimEvidenceAssociations: (
                            assessment.evidence ?? []
                          ).map((e) => ({
                            claimIndex: e.claimIndex,
                            claimText: e.claimText,
                            url: e.url,
                          })),
                        },
                      },
                    );
                    return directReview
                      ? {
                          $each: [
                            this.event('assessed', actor, nextRevision, {
                              details: {
                                assessmentBasis: 'HUMAN_DIRECT_REVIEW',
                                assessedRevision: dto.expectedRevision,
                              },
                            }),
                            approvedEvent,
                          ],
                        }
                      : approvedEvent;
                  })(),
                },
              },
              {
                returnDocument: 'after',
                runValidators: true,
                session: mongoSession,
              },
            )
            .lean()
            .exec();
          if (!updated) throw new ApprovalCasMiss();
        },
        { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } },
      );
    } catch (error) {
      if (error instanceof ApprovalCasMiss)
        await this.throwCas(candidateId, dto.expectedRevision);
      throw error;
    } finally {
      await mongoSession.endSession();
    }
    return this.detail(candidateId);
  }

  async reject(
    candidateId: string,
    dto: CandidateRejectionDto,
    actor: AuthenticatedUser,
  ) {
    const current = await this.requireCandidate(candidateId);
    this.assertNotPublished(current);
    if ((current.reviewStatus ?? 'pending') === 'rejected') {
      throw new ConflictException('Candidate is already rejected');
    }
    const explanation = dto.explanation?.trim() ?? '';
    const note = dto.note?.trim() || null;
    if (dto.reasonCode === 'OTHER' && !explanation) {
      throw new BadRequestException({
        code: 'REJECTION_EXPLANATION_REQUIRED',
        message: 'Human rejection requires a non-empty explanation',
      });
    }
    if (dto.blockSongs?.length)
      await this.blockSongs(current, dto.blockSongs, actor);
    const nextRevision = dto.expectedRevision + 1;
    const decision = {
      decision: 'rejected',
      reasonCode: dto.reasonCode,
      explanation,
      note,
      reviewerId: actor.id,
      reviewerEmail: actor.email,
      decidedAt: new Date(),
      revision: nextRevision,
    };
    const updated = await this.candidates
      .findOneAndUpdate(
        {
          candidateId,
          reviewRevision: dto.expectedRevision,
          publishedContentItemId: null,
          reviewStatus: { $in: ['pending', 'approved', null] },
        },
        {
          $set: { reviewStatus: 'rejected', reviewDecision: decision },
          $inc: { reviewRevision: 1 },
          $push: {
            reviewEvents: this.event('rejected', actor, nextRevision, {
              reasonCode: dto.reasonCode,
              explanation,
              details: note ? { note } : null,
            }),
          },
        },
        { returnDocument: 'after', runValidators: true },
      )
      .lean()
      .exec();
    if (!updated) await this.throwCas(candidateId, dto.expectedRevision);
    return this.detail(candidateId);
  }

  /** Turns down songs of a rejected question, for every Music challenge. */
  private async blockSongs(
    candidate: Pick<EngineCandidateDocument, 'authoring' | 'jobId'>,
    trackIds: readonly number[],
    actor: AuthenticatedUser,
  ): Promise<void> {
    const mine = questionSongs(candidate.authoring);
    const songs = mine.filter(({ trackId }) => trackIds.includes(trackId));
    const job = await this.jobs.findById(candidate.jobId).lean().exec();
    if (!this.songs || !job || songs.length !== new Set(trackIds).size)
      throw new BadRequestException({
        code: 'SONG_NOT_IN_QUESTION',
        message: 'Only a song of this question can be turned down with it',
      });
    await this.songs.block(job.scopeKey, songs, actor.id);
  }

  async rescreenCandidate(
    candidateId: string,
    expectedRevision: number,
    actor: AuthenticatedUser,
  ) {
    const current = await this.requireCandidate(candidateId);
    this.assertIdentityMetadata(current.draft ?? {}, current.authoring);
    this.assertNotPublished(current);
    if (current.reviewRevision !== expectedRevision) {
      await this.throwCas(candidateId, expectedRevision);
    }
    if (current.reviewStatus === 'approved') {
      return this.rescreenApproved(current, expectedRevision, actor);
    }

    const references = await this.references(current.jobId, current);
    const sanitizedDraft = this.storedDraft(current.draft ?? {});

    const session = this.screen.createSession?.({
      worldKey: references.job.worldKey,
      scopeKey: references.job.scopeKey,
      ...this.screeningCorpus(references.job),
    });

    if (typeof this.screen.loadHistoricalScope === 'function') {
      await this.screen.loadHistoricalScope(
        {
          worldKey: references.job.worldKey,
          scopeKey: references.job.scopeKey,
        },
        session,
      );
    }
    await this.readPublishedAnimals(references.job, session);

    const screened = this.screen.screen(
      sanitizedDraft,
      (current.authoring ?? null) as any,
      {
        candidateId,
        scopeKey: references.job.scopeKey,
        worldKey: references.job.worldKey,
        mechanicKey: references.job.mechanicKey,
        session,
      },
    );
    const legacyRecovery = await this.reconstructLegacyBatchOverlaps(
      current,
      sanitizedDraft,
      current.authoring,
      references.job,
    );
    this.mergeFindings(
      screened.findings,
      await this.revalidateBatchFindings(
        { jobId: current.jobId, findings: legacyRecovery.findings },
        sanitizedDraft,
        current.authoring,
        references.job,
      ),
    );
    this.mergeFindings(screened.findings, standingParkedFindings(current));
    screened.passed = !screened.findings.some(
      (finding) => finding.severity === 'blocking',
    );

    const nextRevision = expectedRevision + 1;
    const nextStatus = statusAfterRescreen(current, screened.passed);

    const assignedFamilyKey = (
      current.authoring as { assignedSlot?: { familyKey?: string } } | undefined
    )?.assignedSlot?.familyKey;
    const freshCompliance = assignedFamilyKey
      ? evaluateFamilyCompliance({
          assignedFamilyKey,
          draft: sanitizedDraft,
          authoring: current.authoring,
        })
      : null;
    const updatedAuthoring = current.authoring
      ? {
          ...current.authoring,
          familyCompliance: freshCompliance,
        }
      : null;

    const updated = await this.candidates
      .findOneAndUpdate(
        {
          candidateId,
          reviewRevision: expectedRevision,
          publishedContentItemId: null,
        },
        {
          $set: {
            findings: screened.findings,
            status: nextStatus,
            authoring: updatedAuthoring,
          },
          $inc: { reviewRevision: 1 },
          $push: {
            reviewEvents: this.event('edited', actor, nextRevision, {
              explanation:
                'Automated historical re-screen against catalog inventory',
              details: {
                reScreen: true,
                screenPassed: screened.passed,
                findingCodes: screened.findings.map((f) => f.code),
                ...(legacyRecovery.report.legacy
                  ? { legacyBatchOverlapRecovery: legacyRecovery.report }
                  : {}),
              },
            }),
          },
        },
        { returnDocument: 'after', runValidators: true },
      )
      .lean()
      .exec();

    if (!updated) await this.throwCas(candidateId, expectedRevision);
    return this.detail(candidateId);
  }

  /**
   * R4-C: re-screen of a trusted, approved, unpublished candidate.
   *
   * It runs inside the same snapshot transaction and per-Scope fence as approval
   * and DRAFT creation, so its view of inventory can't interleave with a
   * concurrent approval or DRAFT in that Scope. Exactly one outcome commits,
   * atomically with the new findings and the revision bump:
   *  - APPROVAL CARRIED FORWARD: when the original human approval is verifiable
   *    at this revision and nothing it verified has changed (content, target,
   *    complete inventory, and the exact acknowledged overlap evidence), with no
   *    blocker. The human decision is kept untouched; an
   *    `approval_carried_forward` event records the transition.
   *  - APPROVAL REVOKED: anything else; back to human review, with reasons.
   */
  private async rescreenApproved(
    current: EngineCandidateDocument,
    expectedRevision: number,
    actor: AuthenticatedUser,
  ) {
    const candidateId = current.candidateId;
    const references = await this.references(current.jobId, current);
    const corpus = this.screeningCorpus(references.job);
    const scopeId = references.scope._id;
    const fences = this.connection.model<EngineInventoryFence>(
      EngineInventoryFence.name,
    );
    try {
      await fences
        .updateOne(
          { _id: scopeId },
          { $setOnInsert: { revision: 0 } },
          { upsert: true },
        )
        .exec();
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
    }

    const mongoSession = await this.connection.startSession();
    try {
      await mongoSession.withTransaction(
        async () => {
          const fresh = await this.candidates
            .findOne({ candidateId })
            .session(mongoSession)
            .lean()
            .exec();
          if (!fresh)
            throw new NotFoundException('Content Engine candidate not found');
          if (
            fresh.reviewRevision !== expectedRevision ||
            fresh.reviewStatus !== 'approved' ||
            fresh.publishedContentItemId ||
            fresh.jobId !== current.jobId
          ) {
            throw new ApprovalCasMiss();
          }
          const job = await this.jobs
            .findById(fresh.jobId)
            .session(mongoSession)
            .lean()
            .exec();
          if (
            !job ||
            job.worldKey !== references.job.worldKey ||
            job.scopeKey !== references.job.scopeKey ||
            job.mechanicKey !== references.job.mechanicKey
          ) {
            throw new ConflictException(
              'Candidate target changed; reload before reviewing',
            );
          }
          const target = await resolveHistoricalTarget(
            this.connection.model<World>(World.name),
            this.connection.model<Scope>(Scope.name),
            job.worldKey,
            job.scopeKey,
            mongoSession,
          );
          if (!target || String(target.scope._id) !== String(scopeId))
            throw new ConflictException(
              'Historical target missing, ambiguous, or changed',
            );
          const fenced = await fences
            .updateOne(
              { _id: scopeId },
              { $inc: { revision: 1 } },
              { session: mongoSession },
            )
            .exec();
          if (fenced.matchedCount !== 1)
            throw new ConflictException('Inventory fence missing');

          const screeningSession = this.screen.createSession({
            worldKey: job.worldKey,
            scopeKey: job.scopeKey,
            ...corpus,
          });
          const inventory = await this.screen.loadHistoricalScope(
            { worldKey: job.worldKey, scopeKey: job.scopeKey, mongoSession },
            screeningSession,
          );
          await this.readPublishedAnimals(job, screeningSession);
          const draft = this.storedDraft(fresh.draft ?? {});
          const assignedFamilyKey = (
            fresh.authoring as
              { assignedSlot?: { familyKey?: string } } | undefined
          )?.assignedSlot?.familyKey;
          const priorCompliance = (
            fresh.authoring as
              | {
                  familyCompliance?: {
                    reassignedFamilyKey?: string;
                    effectiveFamilyKey?: string;
                    isCompliant?: boolean;
                    verificationMethod?: string;
                    resolvedByReviewerId?: string;
                  };
                }
              | undefined
          )?.familyCompliance;
          const reassignedFamilyKey = (
            priorCompliance?.reassignedFamilyKey ??
            priorCompliance?.effectiveFamilyKey ??
            ''
          ).trim();
          const evaluatedCompliance = assignedFamilyKey
            ? evaluateFamilyCompliance({
                assignedFamilyKey: reassignedFamilyKey || assignedFamilyKey,
                draft,
                authoring: fresh.authoring,
              })
            : null;
          const freshCompliance = evaluatedCompliance
            ? {
                ...evaluatedCompliance,
                assignedFamilyKey: assignedFamilyKey!,
                ...(reassignedFamilyKey
                  ? {
                      reassignedFamilyKey,
                      effectiveFamilyKey: reassignedFamilyKey,
                    }
                  : {}),
                ...(priorCompliance?.verificationMethod === 'manual_review' &&
                priorCompliance?.resolvedByReviewerId &&
                priorCompliance?.isCompliant === true &&
                (evaluatedCompliance.verificationMethod === 'manual_review' ||
                  Boolean(reassignedFamilyKey))
                  ? {
                      isCompliant: true,
                      verificationMethod: 'manual_review' as const,
                      resolvedByReviewerId:
                        priorCompliance.resolvedByReviewerId,
                    }
                  : {}),
              }
            : null;
          const updatedAuthoring = fresh.authoring
            ? { ...fresh.authoring, familyCompliance: freshCompliance }
            : null;
          const identityMetadata = this.assertIdentityMetadata(
            draft,
            updatedAuthoring,
            fresh.reviewDecision,
          );
          const screened = this.screen.screen(draft, updatedAuthoring, {
            candidateId,
            worldKey: job.worldKey,
            scopeKey: job.scopeKey,
            mechanicKey: job.mechanicKey,
            session: screeningSession,
          });
          const legacyRecovery = await this.reconstructLegacyBatchOverlaps(
            fresh,
            draft,
            updatedAuthoring,
            job,
            mongoSession,
          );
          this.mergeFindings(
            screened.findings,
            await this.revalidateBatchFindings(
              { jobId: fresh.jobId, findings: legacyRecovery.findings },
              draft,
              updatedAuthoring,
              job,
              mongoSession,
            ),
          );
          const passed = !screened.findings.some(
            (finding) => finding.severity === 'blocking',
          );

          // Evaluate every carry-forward condition; any failure revokes.
          const gate = this.overlapGate(screened.findings);
          const acknowledged = this.acknowledgedFingerprints(fresh);
          const required = gate.required.map((e) => e.fingerprint).sort();
          const unacknowledged = required.filter((fp) => !acknowledged.has(fp));
          const withdrawn = [...acknowledged]
            .filter((fp) => !required.includes(fp))
            .sort();
          const decision = fresh.reviewDecision as {
            revision?: number;
            reviewerId?: string;
            reviewerEmail?: string;
            decidedAt?: Date;
            approvedEvidence?: {
              contentHash?: unknown;
              target?: Record<string, unknown>;
            };
          } | null;
          const contentHash = contentVersionHash(draft, identityMetadata);
          const verifiedTarget = {
            worldKey: job.worldKey,
            scopeKey: job.scopeKey,
            mechanicKey: job.mechanicKey,
            scopeId: String(scopeId),
          };
          const approvedEvidence = decision?.approvedEvidence;
          const reasons: string[] = [];
          if (!isApprovalValidAtRevision(fresh, expectedRevision)) {
            reasons.push('APPROVAL_PROVENANCE_UNVERIFIABLE');
          } else if (
            typeof approvedEvidence?.contentHash !== 'string' ||
            !approvedEvidence.target
          ) {
            reasons.push('APPROVAL_EVIDENCE_UNRECORDED');
          } else {
            if (
              !this.matchesApprovedContentHash(
                draft,
                identityMetadata,
                updatedAuthoring,
                approvedEvidence.contentHash,
              )
            )
              reasons.push('CONTENT_CHANGED');
            if (
              Object.entries(verifiedTarget).some(
                ([key, value]) => approvedEvidence.target?.[key] !== value,
              )
            )
              reasons.push('TARGET_CHANGED');
          }
          if (
            inventory.status !== 'COMPLETE' ||
            hasIncompleteHistoricalVerification(screened.findings)
          )
            reasons.push('HISTORICAL_INVENTORY_INCOMPLETE');
          if (!passed) reasons.push('BLOCKING_FINDINGS');
          if (gate.historicalDuplicates.length || gate.batchDuplicates.length)
            reasons.push('PROVEN_DUPLICATE');
          if (gate.unverifiable.length)
            reasons.push('OVERLAP_EVIDENCE_UNVERIFIABLE');
          if (unacknowledged.length)
            reasons.push('OVERLAP_EVIDENCE_UNACKNOWLEDGED');
          if (withdrawn.length) reasons.push('OVERLAP_EVIDENCE_CHANGED');
          if (
            screened.findings.some(
              (f) => f.code === 'FAMILY_COMPLIANCE_MISMATCH',
            )
          )
            reasons.push('FAMILY_COMPLIANCE_MISMATCH');
          const carryForward = reasons.length === 0;

          const nextRevision = expectedRevision + 1;
          const screenDetails = {
            reScreen: true,
            screenPassed: passed,
            findingCodes: screened.findings.map((f) => f.code),
            ...(legacyRecovery.report.legacy
              ? { legacyBatchOverlapRecovery: legacyRecovery.report }
              : {}),
          };
          const event = carryForward
            ? this.event(APPROVAL_CARRIED_FORWARD_EVENT, actor, nextRevision, {
                explanation:
                  'Approval carried forward: automated re-screen verified unchanged content and evidence',
                details: {
                  ...screenDetails,
                  fromRevision: expectedRevision,
                  toRevision: nextRevision,
                  originalApproval: {
                    revision: decision!.revision,
                    reviewerId: decision!.reviewerId,
                    reviewerEmail: decision!.reviewerEmail,
                    decidedAt: decision!.decidedAt ?? null,
                  },
                  verifiedEvidence: {
                    contentHash,
                    target: verifiedTarget,
                    inventoryStatus: inventory.status,
                    inventoryRecordCount: inventory.recordCount ?? null,
                    overlapFingerprints: required,
                  },
                },
              })
            : this.event('edited', actor, nextRevision, {
                explanation:
                  'Automated historical re-screen against catalog inventory',
                details: {
                  ...screenDetails,
                  approvalRevoked: {
                    reasons,
                    unacknowledgedFingerprints: unacknowledged,
                    withdrawnFingerprints: withdrawn,
                    previousDecisionRevision: decision?.revision ?? null,
                  },
                },
              });

          const updated = await this.candidates
            .findOneAndUpdate(
              {
                candidateId,
                reviewRevision: expectedRevision,
                reviewStatus: 'approved',
                publishedContentItemId: null,
              },
              {
                $set: {
                  findings: screened.findings,
                  status: passed ? fresh.status : 'screened_reject',
                  authoring: updatedAuthoring,
                  ...(carryForward
                    ? {}
                    : { reviewStatus: 'pending', reviewDecision: null }),
                },
                $inc: { reviewRevision: 1 },
                $push: { reviewEvents: event },
              },
              {
                returnDocument: 'after',
                runValidators: true,
                session: mongoSession,
              },
            )
            .lean()
            .exec();
          if (!updated) throw new ApprovalCasMiss();
        },
        { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } },
      );
    } catch (error) {
      if (error instanceof ApprovalCasMiss)
        await this.throwCas(candidateId, expectedRevision);
      throw error;
    } finally {
      await mongoSession.endSession();
    }
    return this.detail(candidateId);
  }

  async createDraft(
    candidateId: string,
    expectedRevision: number,
    actor: AuthenticatedUser,
    searchContradictionShown?: boolean,
  ) {
    const existing = await this.publications
      .findOne({ candidateId })
      .lean()
      .exec();
    if (existing) return this.publicationResult(existing, true);

    const current = await this.requireCandidate(candidateId);
    if (current.reviewStatus === 'rejected') {
      throw new ConflictException('Rejected candidates cannot create drafts');
    }
    if (current.reviewStatus !== 'approved') {
      throw new ConflictException(
        'Candidate must be approved by a human reviewer',
      );
    }
    if (current.reviewRevision !== expectedRevision) {
      throw new ConflictException(
        'Candidate changed; reload before creating a draft',
      );
    }
    this.assertDraftCreationSafety(current);
    const canonicalDto = await this.canonicalDto(current);
    const references = await this.references(current.jobId, current);
    const draftMedia = await this.assertMediaReady(current, references.job);
    const corpus = this.screeningCorpus(references.job);
    const scopeId = references.scope._id;
    const fences = this.connection.model<EngineInventoryFence>(
      EngineInventoryFence.name,
    );
    try {
      await fences
        .updateOne(
          { _id: scopeId },
          { $setOnInsert: { revision: 0 } },
          { upsert: true },
        )
        .exec();
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
    }

    const session = await this.connection.startSession();
    try {
      let result!: { contentItemId: string };
      await session.withTransaction(
        async () => {
          const locked = await this.candidates
            .findOne({
              candidateId,
              reviewRevision: expectedRevision,
              reviewStatus: 'approved',
              publishedContentItemId: null,
            })
            .session(session)
            .exec();
          if (!locked)
            throw new ConflictException(
              'Candidate changed before draft creation',
            );

          this.assertDraftCreationSafety(locked);
          const job = await this.jobs
            .findById(locked.jobId)
            .session(session)
            .lean()
            .exec();
          if (
            !job ||
            locked.jobId !== current.jobId ||
            job.worldKey !== references.job.worldKey ||
            job.scopeKey !== references.job.scopeKey ||
            job.mechanicKey !== references.job.mechanicKey
          ) {
            throw new ConflictException(
              'Candidate target changed; reload before creating a draft',
            );
          }
          this.assertSearchSeen(locked, job, searchContradictionShown);
          const target = await resolveHistoricalTarget(
            this.connection.model<World>(World.name),
            this.connection.model<Scope>(Scope.name),
            job.worldKey,
            job.scopeKey,
            session,
          );
          if (
            !target ||
            String(target.scope._id) !== String(scopeId) ||
            String(scopeId) !== canonicalDto.scopeId
          ) {
            throw new ConflictException(
              'Historical target missing, ambiguous, or changed',
            );
          }
          const fenced = await fences
            .updateOne({ _id: scopeId }, { $inc: { revision: 1 } }, { session })
            .exec();
          if (fenced.matchedCount !== 1)
            throw new ConflictException('Inventory fence missing');
          const screeningSession = this.screen.createSession({
            worldKey: job.worldKey,
            scopeKey: job.scopeKey,
            ...corpus,
          });
          const inventory = await this.screen.loadHistoricalScope(
            {
              worldKey: job.worldKey,
              scopeKey: job.scopeKey,
              mongoSession: session,
            },
            screeningSession,
          );
          await this.readPublishedAnimals(job, screeningSession);
          if (inventory.status !== 'COMPLETE')
            throw new ConflictException({
              code: 'HISTORICAL_VERIFICATION_INCOMPLETE',
              message: 'Historical inventory is incomplete',
            });
          const lockedDraft = this.storedDraft(locked.draft ?? {});
          const screened = this.screen.screen(lockedDraft, locked.authoring, {
            candidateId,
            worldKey: job.worldKey,
            scopeKey: job.scopeKey,
            mechanicKey: job.mechanicKey,
            session: screeningSession,
          });
          // R4-A: the approval's persisted acknowledgments must still cover the
          // evidence derived now; anything new or changed needs re-review.
          this.assertOverlapGate(
            this.overlapGate(
              this.mergeFindings(
                [...screened.findings],
                await this.revalidateBatchFindings(
                  locked,
                  lockedDraft,
                  locked.authoring,
                  job,
                  session,
                ),
              ),
            ),
            this.acknowledgedFingerprints(locked),
            'draft',
          );

          // `publishReady` refuses these. A draft made first would leave a
          // question that can be neither published nor rejected.
          if (this.hasReadyPublicationAuthorization(locked))
            this.assertFreshScreening(screened);

          const contentItem = await this.contentItems.create(canonicalDto, {
            session,
          });
          const contentItemId = contentItem.id;
          await this.publications.create(
            [
              {
                candidateId,
                jobId: locked.jobId,
                reviewRevision: expectedRevision,
                contentItemId,
                createdBy: actor.id,
                createdByEmail: actor.email,
              },
            ],
            { session },
          );
          const changed = await this.candidates.updateOne(
            {
              _id: locked._id,
              reviewRevision: expectedRevision,
              reviewStatus: 'approved',
              publishedContentItemId: null,
              ...this.mediaCasFilter(draftMedia),
            },
            {
              $set: {
                publishedContentItemId: contentItemId,
                findings: this.refreshHistoricalReviewFindings(
                  locked.findings ?? [],
                  screened.findings,
                ),
              },
              $inc: { reviewRevision: 1 },
              $push: {
                reviewEvents: this.event(
                  'draft_created',
                  actor,
                  expectedRevision + 1,
                  {
                    details: { contentItemId, status: ContentItemStatus.DRAFT },
                  },
                ),
              },
            },
            { session, runValidators: true },
          );
          if (changed.modifiedCount !== 1) {
            throw new ConflictException(
              'Candidate changed before draft creation',
            );
          }
          result = { contentItemId };
        },
        { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } },
      );
      return {
        ...result,
        status: ContentItemStatus.DRAFT,
        alreadyCreated: false,
      };
    } catch (error) {
      const winner = await this.publications
        .findOne({ candidateId })
        .lean()
        .exec();
      if (winner) return this.publicationResult(winner, true);
      throw error;
    } finally {
      await session.endSession();
    }
  }

  private hasReadyPublicationAuthorization(
    candidate: Pick<EngineCandidateDocument, 'reviewDecision' | 'reviewEvents'>,
  ): boolean {
    const decision = candidate.reviewDecision as {
      readyPublicationAuthorized?: boolean;
      reviewerId?: string;
      reviewerEmail?: string;
      revision?: number;
    } | null;
    return (
      decision?.readyPublicationAuthorized === true &&
      Boolean(
        candidate.reviewEvents?.some(
          (event) =>
            event.action === 'approved' &&
            event.actorId === decision.reviewerId &&
            event.actorEmail === decision.reviewerEmail &&
            event.revision === decision.revision &&
            event.details?.readyPublicationAuthorized === true,
        ),
      )
    );
  }

  async publishReady(
    candidateId: string,
    expectedRevision: number,
    actor: AuthenticatedUser,
    searchContradictionShown?: boolean,
  ) {
    const current = await this.requireCandidate(candidateId);
    const publication = await this.publications
      .findOne({ candidateId })
      .lean()
      .exec();
    if (
      !publication ||
      current.publishedContentItemId !== publication.contentItemId
    )
      throw new ConflictException('Candidate has no linked canonical draft');
    if (!this.hasReadyPublicationAuthorization(current))
      throw new ConflictException(
        'Publication was not authorized by the reviewer',
      );
    if (current.reviewRevision !== expectedRevision)
      await this.throwCas(candidateId, expectedRevision);
    const refs = await this.references(current.jobId, current);
    const media = await this.assertMediaReady(current, refs.job);
    const corpus = this.screeningCorpus(refs.job);
    const fences = this.connection.model<EngineInventoryFence>(
      EngineInventoryFence.name,
    );
    const session = await this.connection.startSession();
    try {
      let contentItemId = publication.contentItemId;
      await session.withTransaction(
        async () => {
          const fresh = await this.candidates
            .findOne({ candidateId })
            .session(session)
            .lean()
            .exec();
          const link = await this.publications
            .findOne({ candidateId })
            .session(session)
            .lean()
            .exec();
          if (
            !fresh ||
            !link ||
            fresh.reviewRevision !== expectedRevision ||
            fresh.publishedContentItemId !== link.contentItemId ||
            link.contentItemId !== publication.contentItemId ||
            fresh.jobId !== current.jobId
          )
            throw new ConflictException(
              'Candidate changed; reload before publication',
            );
          if (!this.hasReadyPublicationAuthorization(fresh))
            throw new ConflictException(
              'Publication was not authorized by the reviewer',
            );
          const alreadyRecorded = (fresh.reviewEvents ?? []).some(
            (event) =>
              event.action === 'ready_published' &&
              event.revision === expectedRevision,
          );
          if (
            expectedRevision !==
            link.reviewRevision + (alreadyRecorded ? 2 : 1)
          )
            throw new ConflictException(
              'Candidate approval or publication revision is stale',
            );
          this.assertDraftCreationSafety({
            ...fresh,
            reviewRevision: link.reviewRevision,
          } as EngineCandidateDocument);
          const job = await this.jobs
            .findById(fresh.jobId)
            .session(session)
            .lean()
            .exec();
          if (
            !job ||
            job.worldKey !== refs.job.worldKey ||
            job.scopeKey !== refs.job.scopeKey ||
            job.mechanicKey !== refs.job.mechanicKey
          )
            throw new ConflictException('Candidate target changed');
          this.assertSearchSeen(fresh, job, searchContradictionShown);
          await this.assertMediaReady(fresh, job);
          const target = await resolveHistoricalTarget(
            this.connection.model<World>(World.name),
            this.connection.model<Scope>(Scope.name),
            job.worldKey,
            job.scopeKey,
            session,
          );
          if (!target || String(target.scope._id) !== String(refs.scope._id))
            throw new ConflictException('Historical target changed');
          const fenced = await fences
            .updateOne(
              { _id: refs.scope._id },
              { $inc: { revision: 1 } },
              { session },
            )
            .exec();
          if (fenced.matchedCount !== 1)
            throw new ConflictException('Inventory fence missing');
          const screeningSession = this.screen.createSession({
            worldKey: job.worldKey,
            scopeKey: job.scopeKey,
            ...corpus,
          });
          const inventory = await this.screen.loadHistoricalScope(
            {
              worldKey: job.worldKey,
              scopeKey: job.scopeKey,
              mongoSession: session,
            },
            screeningSession,
          );
          if (inventory.status !== 'COMPLETE')
            throw new ConflictException({
              code: 'HISTORICAL_VERIFICATION_INCOMPLETE',
              message: 'Historical inventory is incomplete',
            });
          screeningSession.historicalRecords =
            screeningSession.historicalRecords.filter(
              (record) => record.id !== link.contentItemId,
            );
          const draft = this.storedDraft(fresh.draft ?? {});
          const screened = this.screen.screen(draft, fresh.authoring, {
            candidateId,
            worldKey: job.worldKey,
            scopeKey: job.scopeKey,
            mechanicKey: job.mechanicKey,
            session: screeningSession,
          });
          this.assertFreshScreening(screened);
          this.assertOverlapGate(
            this.overlapGate(
              this.mergeFindings(
                [...screened.findings],
                await this.revalidateBatchFindings(
                  fresh,
                  draft,
                  fresh.authoring,
                  job,
                  session,
                ),
              ),
            ),
            this.acknowledgedFingerprints(fresh),
            'draft',
          );
          const item = await this.contentItems.findOne(link.contentItemId, {
            session,
          });
          const approvedHash = (
            fresh.reviewDecision as {
              approvedEvidence?: { contentHash?: string };
            } | null
          )?.approvedEvidence?.contentHash;
          const plainItem = JSON.parse(JSON.stringify(item)) as Record<
            string,
            unknown
          >;
          if (
            !approvedHash ||
            contentVersionHash(
              plainItem,
              candidateIdentityMetadata(plainItem),
            ) !== approvedHash ||
            item.scopeId !== String(target.scope._id) ||
            item.worldId !== String(target.world._id) ||
            item.compatibleChallengeTypeIds.length !== 1 ||
            item.compatibleChallengeTypeIds[0] !==
              String(refs.challengeType._id)
          )
            throw new ConflictException({
              code: 'APPROVED_CONTENT_CHANGED',
              message: 'Canonical content changed since approval',
            });
          if (
            item.status !== ContentItemStatus.DRAFT &&
            item.status !== ContentItemStatus.READY
          )
            throw new ConflictException('Canonical item is not a draft');
          if (
            item.status === ContentItemStatus.READY &&
            item.readiness.blockers.length
          )
            throw new ConflictException({
              code: 'READY_VERIFICATION_FAILED',
              message: 'Existing READY item has readiness blockers',
              issues: item.readiness.blockers,
            });
          if (item.status !== ContentItemStatus.READY)
            await this.contentItems.update(
              link.contentItemId,
              { status: ContentItemStatus.READY },
              { session },
            );
          if (!alreadyRecorded) {
            const changed = await this.candidates.updateOne(
              {
                candidateId,
                reviewRevision: expectedRevision,
                publishedContentItemId: link.contentItemId,
                ...this.mediaCasFilter(media),
              },
              {
                $inc: { reviewRevision: 1 },
                $push: {
                  reviewEvents: this.event(
                    'ready_published',
                    actor,
                    expectedRevision + 1,
                    {
                      details: {
                        contentItemId: link.contentItemId,
                        status: 'ready',
                        // Approvals older than the rule did not record it.
                        ...(searchContradictionOf(fresh)
                          ? { automatedContradictionOverridden: true }
                          : {}),
                      },
                    },
                  ),
                },
              },
              { session, runValidators: true },
            );
            if (changed.modifiedCount !== 1)
              throw new ConflictException(
                'Candidate or media changed before publication',
              );
          }
          contentItemId = link.contentItemId;
        },
        { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } },
      );
      const item = await this.contentItems.findOne(contentItemId);
      if (
        item.status !== ContentItemStatus.READY ||
        item.readiness.blockers.length
      )
        throw new ConflictException({
          code: 'READY_VERIFICATION_FAILED',
          message: 'Canonical READY readback failed',
          issues: item.readiness.blockers,
        });
      await this.growLibrary(current, refs.job, actor);
      return item;
    } finally {
      await session.endSession();
    }
  }

  async bulkApproveAndPublish(
    dto: BulkApproveAndPublishDto,
    actor: AuthenticatedUser,
    mediaReview?: Pick<CandidateMediaReviewService, 'recordReview'>,
  ): Promise<BulkApproveAndPublishResult> {
    const results: BulkApproveAndPublishItemResult[] = [];
    let approvedCount = 0;
    let failedCount = 0;

    for (const item of dto.candidates) {
      let revisionChecked = false;
      try {
        const current = await this.requireCandidate(item.candidateId);
        if ((current.reviewRevision ?? 0) !== item.expectedRevision) {
          await this.throwCas(item.candidateId, item.expectedRevision);
        }
        revisionChecked = true;

        // Accepted before, and publication failed: the recorded approval
        // stands, so only the steps after it run again.
        const resuming =
          current.reviewStatus === 'approved' &&
          this.hasReadyPublicationAuthorization(current);
        if (resuming && item.favourite)
          await this.setFavourite(item.candidateId, true);
        if (
          resuming &&
          current.publishedContentItemId &&
          current.reviewEvents.some(
            (event) => event.action === 'ready_published',
          )
        ) {
          results.push({
            candidateId: item.candidateId,
            status: 'approved',
            contentItemId: current.publishedContentItemId,
          });
          approvedCount += 1;
          continue;
        }

        if (!resuming && item.approveComposerMedia !== false) {
          const [hydrated] = await this.withLiveMediaRights([current]);
          const slots = (hydrated.mediaPlan ??
            []) as unknown as CandidateMediaSlot[];
          const composerPendingSlots = slots.filter(
            (slot) =>
              slot.status === 'resolved' &&
              Boolean(slot.asset?.url?.trim()) &&
              slot.provenance?.provider === COMPOSER_MEDIA_PROVIDER &&
              slot.rights?.status === 'CLEARED' &&
              slot.visualCheck?.status !== 'leaks' &&
              (!slot.review || slot.review.status === 'pending'),
          );
          if (composerPendingSlots.length > 0) {
            // `approve` asks again; asked here so that a refusal leaves the picture as it was.
            const { job } = await this.references(current.jobId, current);
            this.assertSearchSeen(current, job, item.searchContradictionShown);
            if (!mediaReview) {
              throw new ServiceUnavailableException({
                code: 'MEDIA_REVIEW_SERVICE_UNAVAILABLE',
                message:
                  'Media review service is unavailable for composer media approval',
              });
            }
            let mediaRevision =
              item.mediaReviewRevision ?? current.mediaReviewRevision ?? 0;
            for (const slot of composerPendingSlots) {
              const reviewed = await mediaReview.recordReview(
                item.candidateId,
                slot.slotKey,
                {
                  expectedMediaReviewRevision: mediaRevision,
                  status: 'approved',
                },
                actor,
              );
              mediaRevision = reviewed.mediaReviewRevision ?? mediaRevision + 1;
            }
          }
        }

        const approved = resuming
          ? current
          : await this.approve(
              item.candidateId,
              {
                expectedRevision: item.expectedRevision,
                assessmentBasis: 'HUMAN_DIRECT_REVIEW',
                readyPublicationAuthorized: true,
                searchContradictionShown: item.searchContradictionShown,
                ...(item.favourite === true ? { favourite: true } : {}),
              },
              actor,
            );

        if (!approved.publishedContentItemId) {
          await this.createDraft(
            item.candidateId,
            approved.reviewRevision,
            actor,
            item.searchContradictionShown,
          );
        }

        const postDraft = await this.requireCandidate(item.candidateId);
        const published = await this.publishReady(
          item.candidateId,
          postDraft.reviewRevision,
          actor,
          item.searchContradictionShown,
        );

        const publishedRecord = published as unknown as {
          id?: string;
          _id?: unknown;
        } | null;
        const contentItemId = String(
          publishedRecord?.id ??
            publishedRecord?._id ??
            postDraft.publishedContentItemId ??
            '',
        );

        if (current.publishFailure)
          await this.recordPublishFailure(item.candidateId, null);
        results.push({
          candidateId: item.candidateId,
          status: 'approved',
          contentItemId,
        });
        approvedCount += 1;
      } catch (error) {
        const { errorCode, errorMessage } = this.extractBulkError(error);
        const currentRevision = this.conflictRevision(error);
        // About what the page showed, not about the question: kept beside it,
        // the inbox would take «قبول» away from under the warning.
        if (
          revisionChecked &&
          currentRevision === undefined &&
          !(errorCode in SEARCH_REFUSALS)
        )
          await this.recordPublishFailure(item.candidateId, {
            code: errorCode,
            message: errorMessage,
          });
        results.push({
          candidateId: item.candidateId,
          status: 'failed',
          errorCode,
          errorMessage,
          ...(currentRevision === undefined ? {} : { currentRevision }),
        });
        failedCount += 1;
      }
    }

    return { results, approvedCount, failedCount };
  }

  /**
   * «عجبني» on an approved question, or taken back. It teaches the next
   * batches and says nothing about the question itself, so it changes neither
   * the approval nor its revision.
   */
  async setFavourite(
    candidateId: string,
    favourite: boolean,
  ): Promise<{ candidateId: string; favourite: boolean }> {
    const { matchedCount } = await this.candidates
      .updateOne(
        { candidateId, reviewStatus: 'approved' },
        { $set: { 'reviewDecision.favourite': favourite } },
      )
      .exec();
    if (!matchedCount)
      throw new ConflictException({
        code: 'FAVOURITE_NEEDS_APPROVAL',
        message: 'السؤال مو مقبول، فما ينحفظ مع اللي عجبوك.',
      });
    return { candidateId, favourite };
  }

  /** The candidate's real revision, when `error` is a revision conflict. */
  private conflictRevision(error: unknown): number | undefined {
    if (!(error instanceof ConflictException)) return undefined;
    const body = error.getResponse() as { currentRevision?: unknown };
    return typeof body?.currentRevision === 'number'
      ? body.currentRevision
      : undefined;
  }

  /**
   * Keeps why an accept did not publish beside the question, or clears it.
   * Best effort and never a decision: `reviewRevision` stays as it is, and a
   * failure here is logged without changing the item's result.
   */
  private async recordPublishFailure(
    candidateId: string,
    failure: { code: string; message: string } | null,
  ): Promise<void> {
    try {
      if (!failure) {
        await this.candidates
          .updateOne({ candidateId }, { $set: { publishFailure: null } })
          .exec();
        return;
      }
      const { reviewRevision } = await this.requireCandidate(candidateId);
      // Another device may have published or rejected it in the meantime.
      await this.candidates
        .updateOne(
          {
            candidateId,
            reviewRevision,
            reviewStatus: { $ne: 'rejected' },
            'reviewEvents.action': { $ne: 'ready_published' },
          },
          {
            $set: {
              publishFailure: {
                ...failure,
                at: new Date(),
                revision: reviewRevision ?? 0,
              },
            },
          },
        )
        .exec();
    } catch (error) {
      this.logger.warn({
        event: 'engine_publish_failure_not_recorded',
        candidateId,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  }

  private extractBulkError(error: unknown): {
    errorCode: string;
    errorMessage: string;
  } {
    if (error instanceof HttpException) {
      const response = error.getResponse();
      if (typeof response === 'string') {
        return { errorCode: error.name, errorMessage: response };
      }
      if (response && typeof response === 'object') {
        const body = response as {
          code?: unknown;
          message?: unknown;
          reasons?: unknown;
          error?: unknown;
          blockers?: unknown;
          issues?: unknown;
        };
        // The canonical policy's own codes («DUPLICATE_ACCEPTED_ANSWER»): the
        // general message alone does not say what to fix.
        // The READY gate calls the same list «issues», under one general code.
        const named = body.blockers ?? body.issues;
        const blockerCodes = Array.isArray(named)
          ? [
              ...new Set(
                named
                  .map((blocker) => (blocker as { code?: unknown })?.code)
                  .filter(
                    (code): code is string =>
                      typeof code === 'string' && Boolean(code.trim()),
                  ),
              ),
            ]
          : [];
        const errorCode =
          typeof body.code === 'string' &&
          body.code.trim() &&
          !(
            body.code === 'WORLD_CONTENT_VALIDATION_FAILED' &&
            blockerCodes.length
          )
            ? body.code
            : blockerCodes.length
              ? blockerCodes[0]
              : typeof body.error === 'string' && body.error.trim()
                ? body.error
                : error.name;
        const reasons = Array.isArray(body.reasons)
          ? body.reasons.filter(
              (r): r is string => typeof r === 'string' && Boolean(r.trim()),
            )
          : [];
        const message = Array.isArray(body.message)
          ? body.message
              .filter((m): m is string => typeof m === 'string')
              .join('، ')
          : typeof body.message === 'string' && body.message.trim()
            ? body.message
            : error.message;
        return {
          errorCode,
          errorMessage: reasons.length
            ? reasons.join('، ')
            : blockerCodes.length
              ? `${message} (${blockerCodes.join(', ')})`
              : message,
        };
      }
    }
    if (error instanceof Error) {
      return {
        errorCode: error.name || 'UNKNOWN_ERROR',
        errorMessage: error.message,
      };
    }
    return { errorCode: 'UNKNOWN_ERROR', errorMessage: String(error) };
  }

  private async canonicalDto(candidate: EngineCandidateDocument) {
    if (!candidate.draft)
      throw new BadRequestException('Candidate has no draft payload');
    const refs = await this.references(candidate.jobId, candidate);
    this.assertTargetNotRetargeted(candidate.draft, refs);
    const sanitizedDraft = this.storedDraft(candidate.draft);
    const identityMetadata = this.assertIdentityMetadata(
      sanitizedDraft,
      candidate.authoring,
      candidate.reviewDecision,
    );
    const raw = {
      ...sanitizedDraft,
      ...(Object.keys(identityMetadata).length
        ? { metadata: identityMetadata }
        : {}),
      scopeId: String(refs.scope._id),
      compatibleChallengeTypeIds: [String(refs.challengeType._id)],
      status: ContentItemStatus.DRAFT,
    };
    const dto = plainToInstance(CreateContentItemDto, raw);
    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
      stopAtFirstError: false,
    });
    if (errors.length) {
      throw new BadRequestException({
        code: 'CONTENT_SHAPE_INVALID',
        message: 'Candidate does not satisfy CreateContentItemDto',
        errors,
      });
    }
    const compatibility = this.compatibility.evaluate({
      mechanicKey: refs.job.mechanicKey,
      draft: sanitizedDraft,
      references: refs.compatibility,
    });
    if (compatibility.preDraft.blockers.length) {
      throw new BadRequestException({
        message: 'Candidate is incompatible with canonical World Content',
        blockers: compatibility.preDraft.blockers,
      });
    }
    return dto;
  }

  private async references(
    jobId: string,
    candidate?: Partial<EngineCandidateDocument>,
  ) {
    const job = await this.jobs.findById(jobId).lean().exec();
    if (!job) throw new NotFoundException('Content Engine job not found');

    if (
      !job.worldKey?.trim() ||
      !job.scopeKey?.trim() ||
      !job.mechanicKey?.trim()
    ) {
      throw new BadRequestException({
        code: 'TARGET_PROVENANCE_INSUFFICIENT',
        message:
          'Job is missing canonical target provenance (worldKey, scopeKey, or mechanicKey)',
      });
    }

    if (
      (job.specVersion !== undefined && job.specVersion !== null) ||
      (job.generationSpec !== undefined && job.generationSpec !== null)
    ) {
      if (!isGenerationSpecificationComplete(job.generationSpec)) {
        throw new BadRequestException({
          code: 'TARGET_PROVENANCE_INSUFFICIENT',
          message:
            'Job generation specification is incomplete or malformed; cannot verify target provenance',
        });
      }
      if (
        job.generationSpec.worldKey !== job.worldKey ||
        job.generationSpec.scopeKey !== job.scopeKey ||
        job.generationSpec.mechanicKey !== job.mechanicKey
      ) {
        throw new BadRequestException({
          code: 'TARGET_PROVENANCE_MISMATCH',
          message:
            'Job target keys do not match its pinned generation specification',
        });
      }
    }

    if (candidate) {
      if (
        (candidate.contextHash !== undefined &&
          !String(candidate.contextHash ?? '').trim()) ||
        (candidate.promptVersion !== undefined &&
          !String(candidate.promptVersion ?? '').trim())
      ) {
        throw new BadRequestException({
          code: 'CANDIDATE_PROVENANCE_INSUFFICIENT',
          message:
            'Candidate is missing required generation provenance (contextHash or promptVersion)',
        });
      }
    }

    const world = await resolveCanonicalWorld(this.worlds, job.worldKey);
    if (!world)
      throw new BadRequestException(`World "${job.worldKey}" does not exist`);
    const scope = await resolveCanonicalScope(
      this.scopes,
      String(world._id),
      job.scopeKey,
    );
    if (!scope)
      throw new BadRequestException(
        `Scope "${job.scopeKey}" does not exist in the job World`,
      );
    const challengeType = await resolveCanonicalChallengeType(
      this.challengeTypes,
      job.mechanicKey,
    );
    if (!challengeType)
      throw new BadRequestException(
        `ChallengeType "${job.mechanicKey}" does not exist`,
      );
    return {
      job,
      world,
      scope,
      challengeType,
      compatibility: {
        scope: toScopeView(scope),
        worldStatus: world.status,
        challengeType: toChallengeTypeView(challengeType),
      },
    };
  }

  private assertTargetNotRetargeted(
    draft: Record<string, unknown>,
    references: Awaited<ReturnType<ContentEngineReviewService['references']>>,
  ) {
    if (
      draft.worldKey !== undefined &&
      String(draft.worldKey) !== references.job.worldKey
    ) {
      throw new BadRequestException({
        code: 'CANDIDATE_TARGET_IMMUTABLE',
        message: `Candidate World is pinned to "${references.job.worldKey}" and cannot be changed`,
      });
    }
    if (
      draft.worldId !== undefined &&
      String(draft.worldId) !== String(references.scope.worldId)
    ) {
      throw new BadRequestException({
        code: 'CANDIDATE_TARGET_IMMUTABLE',
        message:
          'Candidate World ID is pinned to the job target and cannot be changed',
      });
    }
    if (
      draft.scopeKey !== undefined &&
      String(draft.scopeKey) !== references.job.scopeKey
    ) {
      throw new BadRequestException({
        code: 'CANDIDATE_TARGET_IMMUTABLE',
        message: `Candidate Scope is pinned to "${references.job.scopeKey}" and cannot be changed`,
      });
    }
    if (
      draft.scopeId !== undefined &&
      String(draft.scopeId) !== String(references.scope._id)
    ) {
      throw new BadRequestException({
        code: 'CANDIDATE_TARGET_IMMUTABLE',
        message:
          'Candidate Scope ID is pinned to the job target and cannot be changed',
      });
    }
    if (
      draft.mechanicKey !== undefined &&
      String(draft.mechanicKey) !== references.job.mechanicKey
    ) {
      throw new BadRequestException({
        code: 'CANDIDATE_TARGET_IMMUTABLE',
        message: `Candidate mechanic is pinned to "${references.job.mechanicKey}" and cannot be changed`,
      });
    }
    if (draft.compatibleChallengeTypeIds !== undefined) {
      const ids = Array.isArray(draft.compatibleChallengeTypeIds)
        ? draft.compatibleChallengeTypeIds.map((id) => String(id))
        : [];
      if (ids.length !== 1 || ids[0] !== String(references.challengeType._id)) {
        throw new BadRequestException({
          code: 'CANDIDATE_TARGET_IMMUTABLE',
          message:
            'Candidate compatibleChallengeTypeIds are pinned to the job mechanic and cannot be changed',
        });
      }
    }
    if (
      draft.status !== undefined &&
      draft.status !== ContentItemStatus.DRAFT
    ) {
      throw new BadRequestException({
        code: 'CANDIDATE_STATUS_MUST_BE_DRAFT',
        message: 'Candidate edits cannot promote status beyond draft',
      });
    }
  }

  private stripTargetFields(
    draft: Record<string, unknown>,
  ): Record<string, unknown> {
    const clean = { ...draft };
    for (const key of IMMUTABLE_DRAFT_TARGET_KEYS) {
      delete clean[key];
    }
    return clean;
  }

  /**
   * A stored draft as every review step reads it. Candidates saved before the
   * generator dropped repeated accepted answers are read without them, so they
   * publish with no manual edit. A person's edit is not read through here: it
   * is still told which answer repeats.
   */
  private storedDraft(draft: Record<string, unknown>): Record<string, unknown> {
    return withDistinctAcceptedAnswers(this.stripTargetFields(draft));
  }

  private async validateEditedDraft(
    draft: Record<string, unknown>,
    priorDraft: Record<string, unknown> | null,
    references: Awaited<ReturnType<ContentEngineReviewService['references']>>,
  ) {
    const fieldErrors: Array<{ field: string; code: string; message: string }> =
      [];

    const prompt = draft.prompt as { ar?: unknown } | undefined;
    const promptAr = typeof prompt?.ar === 'string' ? prompt.ar.trim() : '';
    if (!promptAr) {
      fieldErrors.push({
        field: 'prompt.ar',
        code: 'PROMPT_AR_REQUIRED',
        message: 'Arabic question prompt (prompt.ar) is required',
      });
    }

    const answerPayload = draft.answerPayload as
      Record<string, unknown> | undefined;
    const mode =
      typeof answerPayload?.mode === 'string' ? answerPayload.mode : '';
    const priorMode =
      typeof (priorDraft?.answerPayload as { mode?: unknown } | undefined)
        ?.mode === 'string'
        ? String((priorDraft?.answerPayload as { mode?: unknown }).mode)
        : '';
    const allowedModes = compatibleDraftAnswerModesForChallengeAnswerMode(
      references.compatibility.challengeType.answerMode,
    );

    if (!mode) {
      fieldErrors.push({
        field: 'answerPayload.mode',
        code: 'ANSWER_MODE_REQUIRED',
        message: 'Answer payload mode is required',
      });
    } else if (
      mode !== priorMode &&
      allowedModes.length > 0 &&
      !allowedModes.includes(mode)
    ) {
      fieldErrors.push({
        field: 'answerPayload.mode',
        code: 'ANSWER_MODE_MECHANIC_MISMATCH',
        message: `Answer mode "${mode}" is incompatible with mechanic "${references.job.mechanicKey}" (expected ${allowedModes.join(', ')})`,
      });
    }

    if (mode === 'multiple_choice') {
      const options = Array.isArray(answerPayload?.options)
        ? (answerPayload.options as Array<Record<string, unknown>>)
        : [];
      if (options.length < 2 || options.length > 4) {
        fieldErrors.push({
          field: 'answerPayload.options',
          code: 'MC_OPTION_COUNT_OUT_OF_RANGE',
          message:
            'Multiple-choice questions must contain between 2 and 4 options',
        });
      }
      if (
        references.job.mechanicKey === 'marhala' &&
        options.length !== 4
      ) {
        fieldErrors.push({
          field: 'answerPayload.options',
          code: 'MARHALA_ITEM_CHOICES_INVALID',
          message: 'المرحلة questions must contain exactly 4 options (D-123)',
        });
      }
      const seenIds = new Set<string>();
      const seenNormalizedLabels = new Set<string>();
      options.forEach((opt, index) => {
        const optId = typeof opt?.id === 'string' ? opt.id.trim() : '';
        const labelAr =
          typeof (opt?.label as { ar?: unknown } | undefined)?.ar === 'string'
            ? String((opt.label as { ar: string }).ar).trim()
            : '';
        if (!optId) {
          fieldErrors.push({
            field: `answerPayload.options[${index}].id`,
            code: 'MC_OPTION_ID_REQUIRED',
            message: `Option #${index + 1} requires an id`,
          });
        } else if (seenIds.has(optId)) {
          fieldErrors.push({
            field: `answerPayload.options[${index}].id`,
            code: 'MC_OPTION_ID_DUPLICATE',
            message: `Duplicate option id "${optId}"`,
          });
        } else {
          seenIds.add(optId);
        }

        const normalizedLabel = normalizeAnswer(labelAr);
        if (!labelAr || !normalizedLabel) {
          fieldErrors.push({
            field: `answerPayload.options[${index}].label.ar`,
            code: 'MC_OPTION_LABEL_REQUIRED',
            message: `Option #${index + 1} requires a non-empty Arabic label`,
          });
        } else if (seenNormalizedLabels.has(normalizedLabel)) {
          fieldErrors.push({
            field: `answerPayload.options[${index}].label.ar`,
            code: 'DUPLICATE_NORMALIZED_OPTIONS',
            message: `Option #${index + 1} duplicates another option after Arabic answer normalization`,
          });
        } else {
          seenNormalizedLabels.add(normalizedLabel);
        }
      });

      const correctOptionId =
        typeof answerPayload?.correctOptionId === 'string'
          ? answerPayload.correctOptionId.trim()
          : '';
      if (!correctOptionId || !seenIds.has(correctOptionId)) {
        fieldErrors.push({
          field: 'answerPayload.correctOptionId',
          code: 'MC_CORRECT_OPTION_INVALID',
          message: 'correctOptionId must reference one of the option IDs',
        });
      }
    } else if (mode === 'closest') {
      const correctValue = answerPayload?.correctValue;
      if (typeof correctValue !== 'number' || !Number.isFinite(correctValue)) {
        fieldErrors.push({
          field: 'answerPayload.correctValue',
          code: 'CLOSEST_CORRECT_VALUE_INVALID',
          message: 'Closest answer requires a finite correctValue',
        });
      }
      const slider = (
        draft.mechanicPayload as
          { closestSlider?: Record<string, unknown> } | undefined
      )?.closestSlider;
      if (!slider || typeof slider !== 'object') {
        fieldErrors.push({
          field: 'mechanicPayload.closestSlider',
          code: 'CLOSEST_SLIDER_REQUIRED',
          message: 'Closest candidate requires mechanicPayload.closestSlider',
        });
      } else {
        const min = slider.min;
        const max = slider.max;
        const step = slider.step;
        if (
          typeof min !== 'number' ||
          typeof max !== 'number' ||
          typeof step !== 'number' ||
          !Number.isFinite(min) ||
          !Number.isFinite(max) ||
          !Number.isFinite(step)
        ) {
          fieldErrors.push({
            field: 'mechanicPayload.closestSlider',
            code: 'CLOSEST_SLIDER_NUMBERS_INVALID',
            message: 'Closest slider min, max, and step must be finite numbers',
          });
        } else {
          if (min >= max) {
            fieldErrors.push({
              field: 'mechanicPayload.closestSlider.max',
              code: 'CLOSEST_SLIDER_RANGE_INVALID',
              message: 'Closest slider min must be strictly less than max',
            });
          }
          if (step <= 0) {
            fieldErrors.push({
              field: 'mechanicPayload.closestSlider.step',
              code: 'CLOSEST_SLIDER_STEP_INVALID',
              message: 'Closest slider step must be greater than 0',
            });
          }
          if (
            min < max &&
            step > 0 &&
            typeof correctValue === 'number' &&
            Number.isFinite(correctValue)
          ) {
            if (correctValue < min || correctValue > max) {
              fieldErrors.push({
                field: 'answerPayload.correctValue',
                code: 'CLOSEST_TARGET_OUTSIDE_RANGE',
                message: `Target value ${correctValue} must be within slider bounds [${min}, ${max}]`,
              });
            } else {
              const stepsFromMin = (correctValue - min) / step;
              if (Math.abs(stepsFromMin - Math.round(stepsFromMin)) > 1e-6) {
                fieldErrors.push({
                  field: 'answerPayload.correctValue',
                  code: 'CLOSEST_TARGET_OFF_STEP_GRID',
                  message: `Target value ${correctValue} is not reachable from min ${min} in steps of ${step}`,
                });
              }
            }
            const positions = Math.round((max - min) / step) + 1;
            if (positions > 2000) {
              fieldErrors.push({
                field: 'mechanicPayload.closestSlider.step',
                code: 'CLOSEST_SLIDER_TOO_MANY_POSITIONS',
                message: 'Closest slider exceeds maximum 2,000 positions',
              });
            }
          }
        }
      }
    } else if (mode === 'match') {
      const acceptedAnswers = Array.isArray(answerPayload?.acceptedAnswers)
        ? (answerPayload.acceptedAnswers as unknown[])
        : [];
      const maxAnswers = bombMaxAnswers(
        isTextCardPayload(draft.mechanicPayload),
      );
      if (acceptedAnswers.length < 1 || acceptedAnswers.length > maxAnswers) {
        fieldErrors.push({
          field: 'answerPayload.acceptedAnswers',
          code: 'MATCH_ACCEPTED_ANSWERS_COUNT_INVALID',
          message: `Match questions require between 1 and ${maxAnswers} accepted answers`,
        });
      }
      const seenNormalized = new Set<string>();
      acceptedAnswers.forEach((rawAnswer, index) => {
        const text = typeof rawAnswer === 'string' ? rawAnswer.trim() : '';
        const normalized = normalizeAnswer(text);
        if (!text || !normalized) {
          fieldErrors.push({
            field: `answerPayload.acceptedAnswers[${index}]`,
            code: 'MATCH_ANSWER_EMPTY',
            message: `Accepted answer #${index + 1} must be non-empty after normalization`,
          });
        } else if (seenNormalized.has(normalized)) {
          fieldErrors.push({
            field: `answerPayload.acceptedAnswers[${index}]`,
            code: 'DUPLICATE_NORMALIZED_ACCEPTED_ANSWERS',
            message: `Accepted answer #${index + 1} duplicates another accepted answer after normalization`,
          });
        } else {
          seenNormalized.add(normalized);
        }
      });
    }

    const rawScopeId = String(references.scope._id);
    const rawChallengeId = String(references.challengeType._id);
    const rawDto = {
      ...draft,
      scopeId: /^[a-f\d]{24}$/i.test(rawScopeId)
        ? rawScopeId
        : '507f1f77bcf86cd799439011',
      compatibleChallengeTypeIds: [
        /^[a-f\d]{24}$/i.test(rawChallengeId)
          ? rawChallengeId
          : '507f1f77bcf86cd799439012',
      ],
      status: ContentItemStatus.DRAFT,
    };
    const dtoInstance = plainToInstance(CreateContentItemDto, rawDto);
    const dtoErrors = await validate(dtoInstance, {
      whitelist: true,
      forbidNonWhitelisted: true,
      stopAtFirstError: false,
    });

    if (fieldErrors.length > 0 || dtoErrors.length > 0) {
      throw new BadRequestException({
        code: 'CANDIDATE_EDIT_INVALID',
        message:
          fieldErrors[0]?.message ??
          'Candidate edit does not satisfy canonical ContentItem validation',
        fieldErrors,
        errors: dtoErrors,
      });
    }
  }

  private classifyEditChange(
    priorDraft: Record<string, unknown> | null,
    nextDraft: Record<string, unknown>,
    priorClaims: string[],
    nextClaims: string[],
  ): { materialChange: boolean; changedFields: string[] } {
    if (!priorDraft) {
      return { materialChange: true, changedFields: ['draft'] };
    }
    const changedMaterialFields: string[] = [];
    const changedNonMaterialFields: string[] = [];

    const previousMetadata = (priorDraft.metadata ?? {}) as Record<
      string,
      unknown
    >;
    const updatedMetadata = (nextDraft.metadata ?? {}) as Record<
      string,
      unknown
    >;
    for (const key of ['familyKey', 'tags', 'source', 'subject', 'entityId']) {
      if (
        canonicalJson(previousMetadata[key]) !==
        canonicalJson(updatedMetadata[key])
      ) {
        changedMaterialFields.push(`draft.metadata.${key}`);
      }
    }

    for (const key of MATERIAL_DRAFT_KEYS) {
      if (
        canonicalJson(priorDraft[key] ?? null) !==
        canonicalJson(nextDraft[key] ?? null)
      ) {
        changedMaterialFields.push(`draft.${key}`);
      }
    }

    const normalizedPriorClaims = priorClaims
      .map((c) => c.trim())
      .filter(Boolean);
    const normalizedNextClaims = nextClaims
      .map((c) => c.trim())
      .filter(Boolean);
    if (
      canonicalJson(normalizedPriorClaims) !==
      canonicalJson(normalizedNextClaims)
    ) {
      changedMaterialFields.push('factualClaims');
    }

    for (const key of NON_MATERIAL_DRAFT_KEYS) {
      if (
        canonicalJson(priorDraft[key] ?? null) !==
        canonicalJson(nextDraft[key] ?? null)
      ) {
        changedNonMaterialFields.push(`draft.${key}`);
      }
    }

    const allKnownKeys = new Set<string>([
      ...MATERIAL_DRAFT_KEYS,
      ...NON_MATERIAL_DRAFT_KEYS,
    ]);
    for (const key of new Set([
      ...Object.keys(priorDraft),
      ...Object.keys(nextDraft),
    ])) {
      if (!allKnownKeys.has(key)) {
        if (
          canonicalJson(priorDraft[key] ?? null) !==
          canonicalJson(nextDraft[key] ?? null)
        ) {
          changedMaterialFields.push(`draft.${key}`);
        }
      }
    }

    if (changedMaterialFields.length > 0) {
      return {
        materialChange: true,
        changedFields: [...changedMaterialFields, ...changedNonMaterialFields],
      };
    }

    if (changedNonMaterialFields.length > 0) {
      return {
        materialChange: false,
        changedFields: changedNonMaterialFields,
      };
    }

    // If an explicit edit submission kept all fields identical, treat as a
    // full re-save (material) so explicit re-screening/invalidation still runs.
    return {
      materialChange: true,
      changedFields: ['draft'],
    };
  }

  private assertApprovable(
    candidate: EngineCandidateDocument,
    dto: CandidateApprovalDto,
  ) {
    this.assertNotPublished(candidate);
    if (!REVIEWABLE_PIPELINE_STATUSES.includes(candidate.status as never)) {
      throw new ConflictException(
        'Candidate has blocking deterministic findings',
      );
    }
    if (candidate.findings.some((finding) => finding.severity === 'blocking')) {
      throw new ConflictException(
        'Candidate has blocking deterministic findings',
      );
    }
    if (hasIncompleteHistoricalVerification(candidate.findings)) {
      throw new ConflictException({
        code: 'HISTORICAL_VERIFICATION_INCOMPLETE',
        message:
          'Candidate historical duplicate verification is incomplete; approval requires a successful historical re-screen with complete inventory',
      });
    }
    if (
      candidate.findings?.some((f) => f.code === 'FAMILY_COMPLIANCE_MISMATCH')
    ) {
      throw new ConflictException({
        code: 'FAMILY_COMPLIANCE_MISMATCH',
        message:
          'Candidate has a verified canonical family mismatch; approval requires editing the candidate to comply with its assigned family',
      });
    }
    const compatibility = candidate.compatibilityEvaluation as {
      preDraft?: { blockers?: unknown[] };
    } | null;
    if (compatibility?.preDraft?.blockers?.length) {
      throw new ConflictException(
        'Candidate has canonical compatibility blockers',
      );
    }
    const assessment = candidate.humanAssessment as {
      factualState?: string;
      assessedRevision?: number;
      evidence?: Array<{
        url?: string;
        title?: string;
        note?: string;
        claimIndex?: number;
        claimText?: string;
      }>;
    } | null;
    if (
      !assessment ||
      assessment.assessedRevision !== candidate.reviewRevision
    ) {
      throw new ConflictException(
        'Current candidate revision requires human assessment',
      );
    }

    const autoFactState =
      (candidate.factVerification as { state?: string } | null)?.state ?? null;
    const isAutoContradicted =
      autoFactState === 'CONTRADICTED' || candidate.status === 'fact_blocked';

    const validEvidence = Array.isArray(assessment.evidence)
      ? assessment.evidence.filter(
          (item) => typeof item?.url === 'string' && item.url.trim().length > 0,
        )
      : [];
    const evidenceCount = validEvidence.length;

    if (assessment.factualState === 'SUPPORTED') {
      if (dto.factualOverrideCode) {
        throw new BadRequestException({
          code: 'UNNECESSARY_FACTUAL_OVERRIDE',
          message:
            'factualOverrideCode must not be provided when human assessment factualState is SUPPORTED',
        });
      }
      if (isAutoContradicted) {
        throw new ConflictException(
          'Candidate has contradictory automated factual verification; cannot be approved as SUPPORTED without an exceptional override (ACCEPTED_WITH_EVIDENCE) or correcting the claim via edit',
        );
      }
      return;
    }

    if (!dto.factualOverrideCode || !dto.factualOverrideExplanation?.trim()) {
      throw new ConflictException(
        `${assessment.factualState ?? 'UNRESOLVED'} factual assessment requires explicit resolution`,
      );
    }

    if (isAutoContradicted || assessment.factualState === 'CONTRADICTED') {
      if (dto.factualOverrideCode !== 'ACCEPTED_WITH_EVIDENCE') {
        throw new ConflictException(
          'CONTRADICTED factual assessment can only be resolved with ACCEPTED_WITH_EVIDENCE or by editing the candidate and re-assessing',
        );
      }
      if (dto.factualOverrideExplanation.trim().length < 15) {
        throw new BadRequestException({
          code: 'FACTUAL_OVERRIDE_EXPLANATION_INSUFFICIENT',
          message:
            'factualOverrideExplanation must be meaningful (at least 15 characters)',
        });
      }
      if (evidenceCount === 0) {
        throw new ConflictException(
          'ACCEPTED_WITH_EVIDENCE requires at least one recorded evidence URL in the human assessment',
        );
      }
      const claimAssociatedEvidence = validEvidence.filter((item) => {
        const hasExplanation =
          `${item.title ?? ''} ${item.note ?? ''}`.trim().length >= 10;
        const hasClaimRef =
          item.claimIndex !== undefined || Boolean(item.claimText?.trim());
        return hasExplanation && hasClaimRef;
      });
      if (claimAssociatedEvidence.length === 0) {
        throw new ConflictException({
          code: 'CONTRADICTION_OVERRIDE_EVIDENCE_INSUFFICIENT',
          message:
            'ACCEPTED_WITH_EVIDENCE for contradicted claims requires at least one claim-associated evidence source with an explanatory title or note',
        });
      }
      return;
    }

    if (
      dto.factualOverrideCode === 'ACCEPTED_WITH_EVIDENCE' &&
      evidenceCount === 0
    ) {
      throw new ConflictException(
        'ACCEPTED_WITH_EVIDENCE requires at least one recorded evidence URL in the human assessment',
      );
    }

    if (dto.factualOverrideCode === 'CLAIM_CORRECTED') {
      const hasEditEvent = (candidate.reviewEvents ?? []).some(
        (event) => event.action === 'edited',
      );
      if (!hasEditEvent) {
        throw new ConflictException(
          'CLAIM_CORRECTED override requires a recorded human edit on the candidate',
        );
      }
    }
  }

  private async assertCanonicalCompatibilityForApproval(
    candidate: EngineCandidateDocument,
  ): Promise<Record<string, unknown> | null> {
    if (!candidate.draft) {
      throw new ConflictException('Candidate has no draft payload');
    }
    const refs = await this.references(candidate.jobId, candidate);
    this.assertTargetNotRetargeted(candidate.draft, refs);
    const liveCompatibility = this.compatibility.evaluate({
      mechanicKey: refs.job.mechanicKey,
      draft: this.storedDraft(candidate.draft),
      references: refs.compatibility,
    });
    if (liveCompatibility.preDraft.blockers.length > 0) {
      throw new ConflictException({
        code: 'CANDIDATE_COMPATIBILITY_BLOCKED',
        message: 'Candidate has canonical compatibility blockers',
        blockers: liveCompatibility.preDraft.blockers,
      });
    }
    return liveCompatibility as unknown as Record<string, unknown>;
  }

  /** Refuses blocking findings, and names the one that blocks. */
  /**
   * «خمّن المخفي»: an animal is judged beside its whole World, which no Scope
   * inventory holds. Without this a repeat from another Scope was refused only
   * after its draft was made, and could then be neither published nor
   * rejected. `publishReady` does not need it: the item is checked against the
   * World as it turns READY.
   */
  private async readPublishedAnimals(
    job: Pick<EngineJobDocument, 'mechanicKey' | 'worldKey' | 'scopeKey'>,
    session?: DeterministicScreenSession,
  ): Promise<void> {
    if (job.mechanicKey !== QASSA_ATHAR_SLUG) return;
    await this.screen.loadQassaAtharWorld?.(
      { worldKey: job.worldKey, scopeKey: job.scopeKey },
      session,
    );
  }

  private assertFreshScreening(screened: {
    passed: boolean;
    findings: readonly ScreenFinding[];
  }) {
    const blocking = screened.findings.filter(
      (finding) => finding.severity === 'blocking',
    );
    if (screened.passed && !blocking.length) return;
    throw new ConflictException({
      ...(blocking.length ? { code: blocking[0].code } : {}),
      message: 'Fresh screening has blocking findings',
      details: { findingCodes: blocking.map((finding) => finding.code) },
    });
  }

  /**
   * Owner (2026-12-22): a tap publishes a question the search disagrees with
   * only when the page showed what it found, and no question before its own
   * search has ended. Asked again at every step that leads to the game.
   */
  private assertSearchSeen(
    candidate: Pick<EngineCandidateDocument, 'status' | 'factVerification'>,
    job: CheckingJob,
    contradictionShown: boolean | undefined,
  ) {
    const code = searchRefusal(candidate, job, contradictionShown);
    if (!code) return;
    const message = SEARCH_REFUSALS[code];
    // Not a conflict: nothing about the question changed. The question's own
    // page reads `issues` when a step after the approval fails.
    throw new BadRequestException({ code, message, issues: [{ message }] });
  }

  private assertDraftCreationSafety(candidate: EngineCandidateDocument) {
    if (!hasTrustedCandidateApproval(candidate)) {
      throw new ConflictException({
        code: 'UNTRUSTED_CANDIDATE_APPROVAL',
        message:
          'Canonical draft creation requires trusted candidate approval provenance',
      });
    }
    if (!REVIEWABLE_PIPELINE_STATUSES.includes(candidate.status as never)) {
      throw new ConflictException(
        'Candidate has blocking deterministic findings and cannot create a draft',
      );
    }
    const blocking = candidate.findings?.find(
      (finding) => finding.severity === 'blocking',
    );
    if (blocking) {
      throw new ConflictException({
        code: blocking.code,
        message:
          'Candidate has blocking deterministic findings and cannot create a draft',
      });
    }
    if (hasIncompleteHistoricalVerification(candidate.findings)) {
      throw new ConflictException({
        code: 'HISTORICAL_VERIFICATION_INCOMPLETE',
        message:
          'Candidate historical duplicate verification is incomplete; canonical draft creation is blocked',
      });
    }
    if (
      candidate.findings?.some((f) => f.code === 'FAMILY_COMPLIANCE_MISMATCH')
    ) {
      throw new ConflictException({
        code: 'FAMILY_COMPLIANCE_MISMATCH',
        message:
          'Candidate has an unresolved canonical family compliance mismatch and cannot create a draft',
      });
    }
    const assessment = candidate.humanAssessment as {
      factualState?: string;
      assessedRevision?: number;
      evidence?: Array<{
        url?: string;
        title?: string;
        note?: string;
        claimIndex?: number;
        claimText?: string;
      }>;
    } | null;
    const decision = candidate.reviewDecision as {
      decision?: string;
      revision?: number;
      factualOverrideCode?: FactualOverrideCode | null;
      factualOverrideExplanation?: string | null;
      exceptionalOverride?: boolean;
    } | null;

    if (!decision) {
      throw new ConflictException(
        'Candidate must be approved by a human reviewer',
      );
    }
    if (
      decision.decision !== 'approved' ||
      !isApprovalValidAtRevision(candidate, candidate.reviewRevision)
    ) {
      throw new ConflictException(
        'Candidate approval decision is stale for the current revision',
      );
    }
    // R4-C defence in depth: where the approval recorded its verified content,
    // the content being published must still be exactly that content.
    const approvedContentHash = (
      candidate.reviewDecision as {
        approvedEvidence?: { contentHash?: unknown };
      } | null
    )?.approvedEvidence?.contentHash;
    if (typeof approvedContentHash === 'string' && candidate.draft) {
      const draft = this.storedDraft(candidate.draft);
      const identityMetadata = this.assertIdentityMetadata(
        draft,
        candidate.authoring,
        candidate.reviewDecision,
      );
      if (
        !this.matchesApprovedContentHash(
          draft,
          identityMetadata,
          candidate.authoring,
          approvedContentHash,
        )
      ) {
        throw new ConflictException({
          code: 'APPROVED_CONTENT_CHANGED',
          message:
            'Candidate content no longer matches the content the human approval verified',
        });
      }
    }

    if (
      (decision as { assessmentBasis?: string }).assessmentBasis ===
      'HUMAN_DIRECT_REVIEW'
    ) {
      // Owner (2026-12-22): this approval is the owner's own judgment, taken
      // with the search's disagreement in view, so that disagreement does not
      // refuse the draft. Every gate above and after this still applies.
      return;
    }
    if (!assessment) {
      throw new ConflictException(
        'Candidate requires human assessment before draft creation',
      );
    }
    if (
      typeof assessment.assessedRevision === 'number' &&
      assessment.assessedRevision > candidate.reviewRevision
    ) {
      throw new ConflictException(
        'Candidate human assessment revision is inconsistent with the current revision',
      );
    }

    const autoFactState =
      (candidate.factVerification as { state?: string } | null)?.state ?? null;
    const isAutoContradicted =
      autoFactState === 'CONTRADICTED' || candidate.status === 'fact_blocked';

    const validEvidence = Array.isArray(assessment.evidence)
      ? assessment.evidence.filter(
          (item) => typeof item?.url === 'string' && item.url.trim().length > 0,
        )
      : [];
    const evidenceCount = validEvidence.length;

    if (
      (assessment.factualState && assessment.factualState !== 'SUPPORTED') ||
      isAutoContradicted
    ) {
      if (
        !decision.factualOverrideCode ||
        !decision.factualOverrideExplanation?.trim()
      ) {
        throw new ConflictException(
          'Candidate with non-SUPPORTED or contradicted factual state cannot create a draft without an explicit override decision',
        );
      }
      if (
        (assessment.factualState === 'CONTRADICTED' ||
          isAutoContradicted ||
          decision.factualOverrideCode === 'ACCEPTED_WITH_EVIDENCE') &&
        evidenceCount === 0
      ) {
        throw new ConflictException(
          'Candidate approved under ACCEPTED_WITH_EVIDENCE or CONTRADICTED state requires recorded human evidence before draft creation',
        );
      }
      if (isAutoContradicted || assessment.factualState === 'CONTRADICTED') {
        const hasClaimEvidence = validEvidence.some((item) => {
          const hasExplanation =
            `${item.title ?? ''} ${item.note ?? ''}`.trim().length >= 10;
          const hasClaimRef =
            item.claimIndex !== undefined || Boolean(item.claimText?.trim());
          return hasExplanation && hasClaimRef;
        });
        if (!hasClaimEvidence) {
          throw new ConflictException(
            'Contradicted candidate requires claim-associated evidence with explanatory note before draft creation',
          );
        }
      }
    }
  }

  /**
   * §30.22 fail-closed media gate. Required slots come from the registry for
   * the job's own target, so a candidate cannot opt out by omitting its plan.
   * Candidates outside the media contract are ungoverned and pass unchanged.
   */
  /**
   * A family's modality from the catalogue, by key, for one target.
   *
   * Never throws and never blocks: a catalogue that cannot be read leaves the
   * candidate exactly as it was before the gate existed.
   */
  modalityLookup(
    job: {
      worldKey?: string | null;
      scopeKey?: string | null;
    } | null,
  ): (familyKey: string) => string | undefined {
    return (familyKey: string) => {
      if (!this.contexts || !job?.worldKey || !job?.scopeKey) return undefined;
      try {
        const catalog = this.contexts.resolveCanonicalFamiliesForScope({
          worldKey: job.worldKey,
          scopeKey: job.scopeKey,
        });
        return catalog.families.find((family) => family.familyKey === familyKey)
          ?.modality;
      } catch {
        return undefined;
      }
    };
  }

  private mediaReadiness(
    candidate: Pick<
      PresentableCandidate,
      'draft' | 'mediaPlan' | 'mediaReviewRevision'
    > & { authoring?: unknown },
    // `worldKey` only for the catalogue fallback; a job without it simply
    // falls back to nothing, which is the behaviour this gate replaced.
    job: {
      mechanicKey?: string | null;
      scopeKey?: string | null;
      worldKey?: string | null;
    } | null,
  ): CandidateMediaReadiness {
    return evaluateCandidateMedia({
      mechanicKey: job?.mechanicKey,
      scopeKey: job?.scopeKey,
      // The family decides too: a picture family is asked for a picture even
      // where its mechanic declares no slot.
      familyModality: familyModalityOf(
        candidate.authoring,
        this.modalityLookup(job),
      ),
      draft: candidate.draft ?? null,
      mediaPlan: (candidate.mediaPlan ?? []) as unknown as CandidateMediaSlot[],
      mediaReviewRevision: candidate.mediaReviewRevision ?? 0,
    });
  }

  private async assertMediaReady(
    candidate: EngineCandidateDocument,
    job: { mechanicKey: string; scopeKey: string },
  ): Promise<CandidateMediaReadiness> {
    const [live] = await this.withLiveMediaRights([candidate]);
    const readiness = this.mediaReadiness(live, job);
    if (!readiness.ready) {
      throw new ConflictException({
        code: 'MEDIA_NOT_READY',
        message:
          'Required gameplay media is missing, unresolved, unreviewed or rejected',
        blockers: readiness.blockers,
      });
    }
    return readiness;
  }

  /**
   * Text-edit rules for a media-governed candidate. Registry media fields are
   * written only by the media actions, which store verified bytes; a text edit
   * that changes one is refused, which is what keeps a client-supplied URL out
   * of a governed slot. The edit is also CAS'd on the media revision, so a
   * concurrent media action and a text edit cannot overwrite each other's
   * draft. Ungoverned (legacy) candidates are untouched.
   */
  private governedMediaEdit(
    current: EngineCandidateDocument,
    editedDraft: Record<string, unknown>,
    job: { mechanicKey: string; scopeKey: string },
  ): { governed: boolean; filter: Record<string, unknown> } {
    const requirements = resolveMediaRequirements({
      ...job,
      familyModality: familyModalityOf(current.authoring),
    });
    if (!requirements.length) return { governed: false, filter: {} };
    const currentDraft = (current.draft ?? {}) as Record<string, unknown>;
    const changed = requirements
      .filter(
        (requirement) =>
          canonicalJson(draftValueAt(currentDraft, requirement.targetPath)) !==
          canonicalJson(draftValueAt(editedDraft, requirement.targetPath)),
      )
      .map((requirement) => requirement.slotKey);
    if (changed.length) {
      throw new BadRequestException({
        code: 'MEDIA_FIELD_REQUIRES_MEDIA_ACTION',
        message:
          'Gameplay media is changed only through the candidate media actions, never through a text edit',
        slotKeys: changed,
      });
    }
    const revision = current.mediaReviewRevision ?? 0;
    return {
      governed: true,
      filter: {
        mediaReviewRevision: revision === 0 ? { $in: [0, null] } : revision,
      },
    };
  }

  /**
   * Overlays each candidate's media rights with the current `media-rights`
   * record, in one batched read. The record is authoritative and can change
   * after an asset was attached — a later BLOCKED must stop approval — so the
   * stored snapshot is never what a gate decides on. Candidates without media,
   * and deployments without the rights module, are returned unchanged.
   */
  private async withLiveMediaRights<
    T extends { mediaPlan?: Record<string, unknown>[] | null },
  >(candidates: T[]): Promise<T[]> {
    if (!this.mediaRights) return candidates;
    const urls = new Set<string>();
    for (const candidate of candidates) {
      for (const slot of (candidate.mediaPlan ??
        []) as unknown as CandidateMediaSlot[]) {
        const url = slot?.asset?.url?.trim();
        if (url) urls.add(url);
      }
    }
    if (!urls.size) return candidates;
    const now = new Date();
    const statuses = await this.mediaRights.statusForMany([...urls], now);
    // Only an existing record is authoritative. With no record the service
    // answers UNKNOWN, which must not overwrite a stored BLOCKED observation.
    const byUrl = new Map<string, LiveMediaRights>(
      statuses
        .filter((status) => status.recordExists)
        .map((status) => [
          status.assetUrl,
          {
            status: status.assetRights,
            licence: status.licence,
            rightsHolder: status.rightsHolder,
          },
        ]),
    );
    return candidates.map((candidate) =>
      candidate.mediaPlan?.length
        ? {
            ...candidate,
            mediaPlan: withLiveRights(
              candidate.mediaPlan as unknown as CandidateMediaSlot[],
              byUrl,
              now,
            ) as unknown as Record<string, unknown>[],
          }
        : candidate,
    );
  }

  /**
   * Media decisions are versioned separately from text, so the text CAS alone
   * would not notice a media decision landing between the gate and the write.
   * Only governed candidates get the extra condition; legacy filters are
   * unchanged. A missing field and 0 are the same revision.
   */
  private mediaCasFilter(
    readiness: CandidateMediaReadiness,
  ): Record<string, unknown> {
    if (!readiness.governed) return {};
    return readiness.mediaReviewRevision === 0
      ? { mediaReviewRevision: { $in: [0, null] } }
      : { mediaReviewRevision: readiness.mediaReviewRevision };
  }

  private assertNotPublished(candidate: EngineCandidateDocument) {
    if (candidate.publishedContentItemId) {
      throw new ConflictException(
        'Candidate already created a canonical draft',
      );
    }
  }

  /**
   * R4-A: re-derives saved in-batch evidence against each referenced sibling's
   * current content. Historical evidence is always re-derived by a fresh screen;
   * only batch findings need this, because a historical-only screen cannot see
   * siblings. Saved in-batch duplicates stay as they are (still blocking).
   */
  private async revalidateBatchFindings(
    candidate: Pick<EngineCandidateDocument, 'jobId' | 'findings'>,
    draft: Record<string, unknown>,
    authoring: Record<string, unknown> | null | undefined,
    target: { worldKey: string; scopeKey: string; mechanicKey?: string },
    mongoSession?: ClientSession,
  ): Promise<ScreenFinding[]> {
    const findings: ScreenFinding[] = [];
    for (const prior of candidate.findings ?? []) {
      if (
        prior.code === 'DUPLICATE_IN_BATCH' ||
        prior.code === 'CONFLICTING_ANSWER_KEY_IN_BATCH'
      ) {
        findings.push(this.plainFinding(prior));
        continue;
      }
      if (prior.code !== 'POTENTIAL_OVERLAP_IN_BATCH') continue;
      const reference = prior.evidence?.reference;
      if (
        !prior.fingerprint ||
        reference?.kind !== 'BATCH_CANDIDATE' ||
        !reference.id
      ) {
        // Legacy or unidentifiable evidence: kept, and never acknowledgeable.
        findings.push(this.plainFinding(prior));
        continue;
      }
      const query = this.candidates.findOne({
        candidateId: reference.id,
        jobId: candidate.jobId,
      });
      if (mongoSession) query.session(mongoSession);
      const sibling = await query.lean().exec();
      if (!sibling) {
        findings.push(this.plainFinding(prior, { unverifiable: true }));
        continue;
      }
      // A rejected sibling never enters inventory unless it is re-reviewed, and
      // then it is screened against this candidate. An approved or published one
      // is inventory, re-derived by the fresh historical screen instead.
      if (
        sibling.reviewStatus !== 'pending' ||
        sibling.publishedContentItemId ||
        !sibling.draft
      ) {
        continue;
      }
      let recomputed: ReturnType<typeof compareBatchCandidates>;
      try {
        recomputed = compareBatchCandidates({
          candidateDraft: draft,
          candidateAuthoring: authoring,
          referenceId: sibling.candidateId,
          referenceDraft: this.storedDraft(sibling.draft),
          referenceAuthoring: sibling.authoring,
          scopeKey: target.scopeKey,
          worldKey: target.worldKey,
          mechanicKey: target.mechanicKey,
        });
      } catch (error) {
        if (!(error instanceof CandidateIdentityConflictError)) throw error;
        findings.push(this.plainFinding(prior, { unverifiable: true }));
        continue;
      }
      const { comparison, evidence } = recomputed;
      if (comparison.result === 'DUPLICATE') {
        findings.push({
          code:
            comparison.reasonCode === 'SAME_PUZZLE_CONFLICTING_ANSWER'
              ? 'CONFLICTING_ANSWER_KEY_IN_BATCH'
              : 'DUPLICATE_IN_BATCH',
          severity: 'blocking',
          message:
            comparison.reasonCode === 'SAME_PUZZLE_CONFLICTING_ANSWER'
              ? 'another candidate offers this same puzzle with a different correct answer'
              : 'another candidate asks the same thing',
        });
      } else if (comparison.result === 'POTENTIAL_OVERLAP') {
        findings.push(
          withOverlapEvidence(
            {
              code: 'POTENTIAL_OVERLAP_IN_BATCH',
              severity: 'warning',
              message: `another candidate in this batch potentially overlaps: ${comparison.explanation}`,
            },
            evidence,
          ),
        );
      }
    }
    return findings;
  }

  /**
   * R4-B legacy recovery (explicit re-screen only). An in-batch overlap saved
   * before R4-A names no sibling, but its original comparison set is known: the
   * same job's earlier-ordinal siblings, screened in ordinal order under the same
   * rules. Comparing against every earlier pending sibling is a superset of that
   * set, so it can only find more overlaps, never fewer. Each overlap found
   * becomes a fresh, referenced finding; if none overlaps, the legacy claim no
   * longer holds for any existing candidate. A sibling that cannot be compared
   * keeps the legacy finding in place (fail closed). No fingerprint is invented.
   */
  private async reconstructLegacyBatchOverlaps(
    candidate: Pick<
      EngineCandidateDocument,
      'candidateId' | 'jobId' | 'ordinal' | 'findings'
    >,
    draft: Record<string, unknown>,
    authoring: Record<string, unknown> | null | undefined,
    target: { worldKey: string; scopeKey: string; mechanicKey?: string },
    mongoSession?: ClientSession,
  ): Promise<{
    findings: ScreenFinding[];
    report: { legacy: number; rebuilt: number; resolved: number; kept: number };
  }> {
    const all = [...(candidate.findings ?? [])];
    const legacy = all.filter(
      (f) =>
        f.code === 'POTENTIAL_OVERLAP_IN_BATCH' &&
        (!f.fingerprint || f.evidence?.reference?.kind !== 'BATCH_CANDIDATE'),
    );
    const report = { legacy: legacy.length, rebuilt: 0, resolved: 0, kept: 0 };
    if (!legacy.length) return { findings: all, report };

    const siblingQuery = this.candidates
      .find({
        jobId: candidate.jobId,
        candidateId: { $ne: candidate.candidateId },
        ...(typeof candidate.ordinal === 'number'
          ? { ordinal: { $lt: candidate.ordinal } }
          : {}),
        reviewStatus: 'pending',
        publishedContentItemId: null,
      })
      .sort({ ordinal: 1 });
    if (mongoSession) siblingQuery.session(mongoSession);
    const siblings = await siblingQuery.lean().exec();

    const rebuilt: ScreenFinding[] = [];
    for (const sibling of siblings) {
      if (!sibling.draft) continue;
      let recomputed: ReturnType<typeof compareBatchCandidates>;
      try {
        recomputed = compareBatchCandidates({
          candidateDraft: draft,
          candidateAuthoring: authoring,
          referenceId: sibling.candidateId,
          referenceDraft: this.storedDraft(sibling.draft),
          referenceAuthoring: sibling.authoring,
          scopeKey: target.scopeKey,
          worldKey: target.worldKey,
          mechanicKey: target.mechanicKey,
        });
      } catch (error) {
        if (!(error instanceof CandidateIdentityConflictError)) throw error;
        report.kept = legacy.length;
        return { findings: all, report };
      }
      const { comparison, evidence } = recomputed;
      if (comparison.result === 'POTENTIAL_OVERLAP') {
        rebuilt.push(
          withOverlapEvidence(
            {
              code: 'POTENTIAL_OVERLAP_IN_BATCH',
              severity: 'warning',
              message: `another candidate in this batch potentially overlaps: ${comparison.explanation}`,
            },
            evidence,
          ),
        );
      } else if (comparison.result === 'DUPLICATE') {
        const conflicting =
          comparison.reasonCode === 'SAME_PUZZLE_CONFLICTING_ANSWER';
        rebuilt.push({
          code: conflicting
            ? 'CONFLICTING_ANSWER_KEY_IN_BATCH'
            : 'DUPLICATE_IN_BATCH',
          severity: 'blocking',
          message: conflicting
            ? 'another candidate offers this same puzzle with a different correct answer'
            : 'another candidate asks the same thing',
        });
      }
    }

    report.rebuilt = rebuilt.length;
    report.resolved = rebuilt.length ? 0 : legacy.length;
    return {
      findings: [...all.filter((f) => !legacy.includes(f)), ...rebuilt],
      report,
    };
  }

  private plainFinding(
    finding: ScreenFinding,
    options?: { unverifiable?: boolean },
  ): ScreenFinding {
    const plain: ScreenFinding = {
      code: finding.code,
      severity: finding.severity,
      message: finding.message,
    };
    // An unverifiable reference keeps no fingerprint, so it can never be
    // satisfied by an acknowledgment.
    if (!options?.unverifiable && finding.fingerprint && finding.evidence) {
      plain.fingerprint = finding.fingerprint;
      plain.evidence = {
        candidateContentHash: finding.evidence.candidateContentHash,
        reasonCode: finding.evidence.reasonCode ?? null,
        reference: { ...finding.evidence.reference },
      };
    }
    return plain;
  }

  private mergeFindings(base: ScreenFinding[], extra: ScreenFinding[]) {
    for (const finding of extra) {
      if (
        !base.some(
          (existing) =>
            existing.code === finding.code &&
            existing.message === finding.message &&
            existing.fingerprint === finding.fingerprint,
        )
      ) {
        base.push(finding);
      }
    }
    return base;
  }

  /** Refresh historical review findings while preserving unrelated and batch evidence. */
  private refreshHistoricalReviewFindings(
    existing: ScreenFinding[],
    fresh: ScreenFinding[],
  ) {
    const codes = new Set([
      'SUBJECTIVE_COMPARISON_INCONCLUSIVE',
      'POTENTIAL_OVERLAP_HISTORICAL_CONTENT',
      'POTENTIAL_OVERLAP_HISTORICAL_DRAFT',
      'POTENTIAL_OVERLAP_APPROVED_CANDIDATE',
    ]);
    return [
      ...existing.filter((finding) => !codes.has(finding.code)),
      ...fresh
        .filter((finding) => codes.has(finding.code))
        .map((finding) => this.plainFinding(finding)),
    ];
  }

  /** Classifies freshly derived findings for the R4-A overlap gate. */
  private overlapGate(findings: ScreenFinding[]) {
    const historicalDuplicates: ScreenFinding[] = [];
    const batchDuplicates: ScreenFinding[] = [];
    const unverifiable: ScreenFinding[] = [];
    const required = new Map<string, OverlapEvidence>();
    for (const finding of findings) {
      if (PROVEN_HISTORICAL_DUPLICATE_PATTERN.test(finding.code)) {
        historicalDuplicates.push(finding);
      } else if (
        finding.code === 'DUPLICATE_IN_BATCH' ||
        finding.code === 'CONFLICTING_ANSWER_KEY_IN_BATCH'
      ) {
        batchDuplicates.push(finding);
      } else if (isOverlapCode(finding.code)) {
        const reference = finding.evidence?.reference;
        if (!finding.fingerprint || !finding.evidence || !reference?.id) {
          unverifiable.push(finding);
          continue;
        }
        required.set(finding.fingerprint, {
          code: finding.code,
          fingerprint: finding.fingerprint,
          candidateContentHash: finding.evidence.candidateContentHash,
          reasonCode: finding.evidence.reasonCode ?? null,
          reference: {
            kind: reference.kind as OverlapEvidence['reference']['kind'],
            id: reference.id,
            contentHash: reference.contentHash,
          },
        });
      }
    }
    return {
      historicalDuplicates,
      batchDuplicates,
      unverifiable,
      required: [...required.values()],
    };
  }

  /**
   * Proven duplicates always block; overlap evidence must be acknowledged
   * exactly. During approval every submitted fingerprint must also match fresh
   * evidence, so a stale acknowledgment is refused rather than ignored.
   */
  private assertOverlapGate(
    gate: ReturnType<ContentEngineReviewService['overlapGate']>,
    acknowledged: ReadonlySet<string>,
    mode: 'approval' | 'draft',
  ) {
    if (gate.historicalDuplicates.length) {
      throw new ConflictException({
        code: 'HISTORICAL_DUPLICATE_OR_OVERLAP',
        message: 'Historical duplicate screening changed; review is required',
      });
    }
    if (gate.batchDuplicates.length) {
      throw new ConflictException({
        code: 'DUPLICATE_IN_BATCH',
        message:
          'Another candidate in this batch now duplicates this candidate; review is required',
      });
    }
    if (gate.unverifiable.length) {
      throw new ConflictException({
        code: 'OVERLAP_EVIDENCE_UNVERIFIABLE',
        message:
          'Potential overlap evidence cannot be verified against a stable reference; it cannot be acknowledged',
        details: { findingCodes: gate.unverifiable.map((f) => f.code) },
      });
    }
    const requiredFingerprints = new Set(
      gate.required.map((evidence) => evidence.fingerprint),
    );
    const missing = gate.required
      .filter((evidence) => !acknowledged.has(evidence.fingerprint))
      .map((evidence) => evidence.fingerprint);
    const stale =
      mode === 'approval'
        ? [...acknowledged].filter((fp) => !requiredFingerprints.has(fp))
        : [];
    if (!missing.length && !stale.length) return;
    throw new ConflictException({
      code: missing.length
        ? 'OVERLAP_ACKNOWLEDGMENT_REQUIRED'
        : 'OVERLAP_ACKNOWLEDGMENT_STALE',
      message:
        mode === 'draft'
          ? 'Potential overlap evidence changed since approval; the candidate must be re-reviewed'
          : missing.length
            ? 'Potential overlap requires explicit acknowledgment of the current evidence'
            : 'Submitted overlap acknowledgment no longer matches current evidence',
      details: {
        overlaps: gate.required.map(describeOverlapEvidence),
        missing,
        stale,
      },
    });
  }

  private acknowledgedFingerprints(candidate: {
    reviewDecision?: unknown;
  }): Set<string> {
    const acknowledgments = (
      candidate.reviewDecision as {
        overlapAcknowledgments?: Array<{ fingerprint?: unknown }>;
      } | null
    )?.overlapAcknowledgments;
    return new Set(
      (Array.isArray(acknowledgments) ? acknowledgments : [])
        .map((ack) => ack?.fingerprint)
        .filter((fp): fp is string => typeof fp === 'string'),
    );
  }

  private assertIdentityMetadata(
    draft: Record<string, unknown>,
    authoring?: Record<string, unknown> | null,
    reviewDecision?: Record<string, unknown> | null,
  ) {
    try {
      return candidateIdentityMetadata(draft, authoring, reviewDecision);
    } catch (error) {
      if (!(error instanceof CandidateIdentityConflictError)) throw error;
      throw new ConflictException({
        code: 'CANDIDATE_IDENTITY_CONFLICT',
        message: error.message,
        details: { field: error.field },
      });
    }
  }

  private matchesApprovedContentHash(
    draft: Record<string, unknown>,
    identityMetadata: Record<string, unknown>,
    authoring: Record<string, unknown> | null | undefined,
    approvedContentHash: string,
  ): boolean {
    if (contentVersionHash(draft, identityMetadata) === approvedContentHash) {
      return true;
    }
    const draftMeta = (
      draft.metadata && typeof draft.metadata === 'object' ? draft.metadata : {}
    ) as Record<string, unknown>;
    const hasExplicitFamilyKey =
      typeof draftMeta.familyKey === 'string' ||
      typeof authoring?.familyKey === 'string';
    if (!hasExplicitFamilyKey && identityMetadata.familyKey !== undefined) {
      const legacyMetadata = { ...identityMetadata };
      delete legacyMetadata.familyKey;
      return contentVersionHash(draft, legacyMetadata) === approvedContentHash;
    }
    return false;
  }

  private async requireCandidate(candidateId: string) {
    const candidate = await this.candidates
      .findOne({ candidateId })
      .lean()
      .exec();
    if (!candidate)
      throw new NotFoundException('Content Engine candidate not found');
    return candidate;
  }

  private async throwCas(
    candidateId: string,
    expectedRevision: number,
  ): Promise<never> {
    const current = await this.candidates
      .findOne({ candidateId })
      .lean()
      .exec();
    if (!current)
      throw new NotFoundException('Content Engine candidate not found');
    throw new ConflictException({
      message: 'Candidate changed; reload before reviewing',
      expectedRevision,
      currentRevision: current.reviewRevision,
    });
  }

  private event(
    action: CandidateReviewEvent['action'],
    actor: AuthenticatedUser,
    revision: number,
    fields: Partial<CandidateReviewEvent> = {},
  ): CandidateReviewEvent {
    return {
      action,
      actorId: actor.id,
      actorEmail: actor.email,
      occurredAt: new Date(),
      revision,
      reasonCode: fields.reasonCode ?? null,
      explanation: fields.explanation ?? null,
      details: fields.details ?? null,
    };
  }

  private publicationResult(
    publication: Pick<EngineDraftPublicationDocument, 'contentItemId'>,
    alreadyCreated: boolean,
  ) {
    return {
      contentItemId: publication.contentItemId,
      status: ContentItemStatus.DRAFT,
      alreadyCreated,
    };
  }

  private failedRequiredOddPieceSlot(
    candidate: PresentableCandidate,
    job: PresentableJob | null,
  ): CandidateMediaSlot | undefined {
    if (job?.mechanicKey !== ODD_PIECE_SLUG) return undefined;
    const plan = (candidate.mediaPlan ?? []) as unknown as CandidateMediaSlot[];
    return plan.find(
      (slot) =>
        slot &&
        slot.purpose === 'gameplay' &&
        slot.required &&
        slot.status === 'failed',
    );
  }

  private quickReviewReasons(
    candidate: PresentableCandidate,
    job: PresentableJob | null,
    targetResolutionError: string | null = null,
    options: { mediaAside?: boolean; overlapAside?: boolean } = {},
  ): string[] {
    const reasons: string[] = [];
    const failedOddPiece = this.failedRequiredOddPieceSlot(candidate, job);
    if (
      (candidate.reviewStatus ?? 'pending') !== 'pending' ||
      candidate.publishedContentItemId
    )
      reasons.push('المرشح ليس بانتظار المراجعة.');
    if (!job || targetResolutionError)
      reasons.push('تعذر التحقق من هدف المرشح.');
    if (searchNotFinished(candidate, job))
      reasons.push(SEARCH_REFUSALS.SEARCH_NOT_FINISHED);
    const draft = candidate.draft as {
      prompt?: { ar?: unknown };
      answerPayload?: unknown;
    } | null;
    if (
      !draft ||
      typeof draft.prompt?.ar !== 'string' ||
      !draft.prompt.ar.trim() ||
      !draft.answerPayload ||
      typeof draft.answerPayload !== 'object'
    )
      reasons.push('بيانات السؤال أو الإجابة غير مكتملة.');
    if (failedOddPiece) {
      if (!options.mediaAside) {
        reasons.push(oddPieceMediaFailureLabel(failedOddPiece.failureReason));
      }
    } else if (
      job &&
      ![
        'read-your-opponent',
        'closest',
        'bomb',
        'combo',
        'moving-xo',
        'marhala',
        'first-note',
        // لا تحرقها: the batch card shows the dish whole — name, picture and
        // the eight cards with the five marked — so it is judged there.
        'la-tahriqha',
        // خمّن المخفي: the batch card shows the animal's record — names, one
        // value per column and its source — so it is judged there.
        'qassa-athar',
        // أفضل 5: the batch card shows the title, the ranking basis and
        // source, and all ten entries with the five ranks and five traps
        // (owner, 2026-12-14: one tap, not a detailed review per card).
        'top-5',
        // رسالة من المسافر: the batch card shows the photo, the point or the
        // whole country on the game's map, the forbidden words and the clues.
        'travel-call',
        // القطها: the batch card shows the five clues in order, the page
        // behind each, the film and every accepted answer.
        'laqatha',
      ].includes(job.mechanicKey)
    )
      reasons.push('تتطلب الميكانيكية مراجعة تفصيلية.');
    if (
      job?.mechanicKey === 'qassa-athar' &&
      qassaAtharPayloadProblems(candidate.draft?.mechanicPayload).length
    )
      reasons.push('سجل الحيوان ناقص: قيمة واحدة لكل عمود من قائمته.');
    if (
      job?.mechanicKey === 'top-5' &&
      top5PayloadProblems(candidate.draft?.mechanicPayload).length
    )
      reasons.push(
        'بطاقات أفضل 5 غير مكتملة: عشر، خمس مرتبة من 1 إلى 5 وخمس فخ.',
      );
    if (
      job?.mechanicKey === 'laqatha' &&
      laqathaPayloadProblems(candidate.draft?.mechanicPayload).length
    )
      reasons.push('الأدلة ناقصة: خمسة بالترتيب، من 5 نقاط إلى نقطة.');
    if (job?.mechanicKey === 'travel-call') {
      const place = candidate.draft?.mechanicPayload as
        Partial<TravelCallPayload> | undefined;
      if (travelCallContractProblems(place).length)
        reasons.push(
          place?.answer === 'country'
            ? 'بيانات الدولة ناقصة: لازم اسم اللي في الصورة ويكون من الكلمات الممنوعة، وثلاث تلميحات ومن 3 إلى 5 كلمات ممنوعة.'
            : 'بيانات المكان ناقصة: لازم نقطة على الخريطة وثلاث تلميحات ومن 3 إلى 5 كلمات ممنوعة.',
        );
    }
    if (
      job?.mechanicKey === 'la-tahriqha' &&
      validateLaTahriqhaPayload(
        candidate.draft?.mechanicPayload as Partial<LaTahriqhaPayload> | undefined,
      ).length
    )
      reasons.push('بطاقات الطبق غير مكتملة: ثمانية، خمس صحيحة وثلاث مشتتة.');
    if (
      job?.mechanicKey === 'bomb' ||
      job?.mechanicKey === 'combo' ||
      job?.mechanicKey === 'first-note' ||
      job?.mechanicKey === 'qassa-athar' ||
      job?.mechanicKey === 'laqatha'
    ) {
      const accepted = draft?.answerPayload as
        { mode?: string; acceptedAnswers?: unknown } | undefined;
      if (
        accepted?.mode !== 'match' ||
        !Array.isArray(accepted.acceptedAnswers) ||
        accepted.acceptedAnswers.length === 0 ||
        accepted.acceptedAnswers.some(
          (entry) => typeof entry !== 'string' || !entry.trim(),
        )
      )
        reasons.push('الإجابات المقبولة غير مكتملة.');
    }
    if (job?.mechanicKey === 'first-note') {
      const clue = (
        candidate.draft?.mechanicPayload as
          { contextualClue?: { ar?: unknown } } | undefined
      )?.contextualClue?.ar;
      if (typeof clue !== 'string' || !clue.trim())
        reasons.push('تلميح ما قبل المزاد ناقص.');
    }
    if (job?.mechanicKey === 'combo') {
      const stage = (
        candidate.draft?.mechanicPayload as
          | { comboStage?: unknown }
          | undefined
      )?.comboStage;
      if (
        typeof stage !== 'number' ||
        !Number.isInteger(stage) ||
        stage < 1 ||
        stage > 4
      )
        reasons.push('مرحلة الكومبو غير مكتملة.');
    }
    const answer = draft?.answerPayload as
      | {
          mode?: string;
          options?: Array<{ id?: string; label?: { ar?: string } }>;
          correctOptionId?: string;
          correctValue?: number;
        }
      | undefined;
    // إكس أو takes a typed answer too: accepted answers stand in for options.
    const typedXo =
      job?.mechanicKey === 'moving-xo' && answer?.mode === 'match';
    if (typedXo) {
      const accepted = (
        draft?.answerPayload as { acceptedAnswers?: unknown } | undefined
      )?.acceptedAnswers;
      if (
        !Array.isArray(accepted) ||
        accepted.length === 0 ||
        accepted.some((entry) => typeof entry !== 'string' || !entry.trim())
      )
        reasons.push('الإجابات المقبولة غير مكتملة.');
    }
    if (
      !typedXo &&
      (job?.mechanicKey === 'read-your-opponent' ||
        job?.mechanicKey === 'moving-xo' ||
        job?.mechanicKey === 'marhala') &&
      (answer?.mode !== 'multiple_choice' ||
        !Array.isArray(answer.options) ||
        answer.options.length < 2 ||
        answer.options.some(
          (option) => !option.id || !option.label?.ar?.trim(),
        ) ||
        !answer.options.some((option) => option.id === answer.correctOptionId))
    )
      reasons.push('خيارات الإجابة أو الإجابة الصحيحة غير مكتملة.');
    // D-123: exactly four options, read apart once normalized.
    if (
      job?.mechanicKey === 'marhala' &&
      answer?.mode === 'multiple_choice' &&
      Array.isArray(answer.options) &&
      (answer.options.length !== 4 ||
        new Set(
          answer.options
            .map((option) => normalizeAnswer(option.label?.ar ?? ''))
            .filter(Boolean),
        ).size !== 4)
    )
      reasons.push('المرحلة تحتاج أربعة خيارات مختلفة بالضبط.');
    if (job?.mechanicKey === 'closest') {
      const slider = (
        candidate.draft?.mechanicPayload as
          | { closestSlider?: { min?: number; max?: number; step?: number } }
          | undefined
      )?.closestSlider;
      if (
        answer?.mode !== 'closest' ||
        !Number.isFinite(answer.correctValue) ||
        !slider ||
        !Number.isFinite(slider.min) ||
        !Number.isFinite(slider.max) ||
        !Number.isFinite(slider.step)
      )
        reasons.push('الإجابة أو نطاق التقدير غير مكتمل.');
    }
    if (
      job?.mechanicKey === 'marhala' &&
      !isMarhalaDifficulty(
        (
          candidate.draft?.mechanicPayload as
            { marhalaDifficulty?: unknown } | undefined
        )?.marhalaDifficulty,
      )
    ) {
      reasons.push('بند الصعوبة ناقص أو غير صالح.');
    }
    if (
      !REVIEWABLE_PIPELINE_STATUSES.includes(
        (candidate.status ?? '') as never,
      ) ||
      candidate.findings?.some((f) => f.severity === 'blocking')
    )
      reasons.push('توجد ملاحظات مانعة.');
    if (hasIncompleteHistoricalVerification(candidate.findings))
      reasons.push('التحقق التاريخي غير مكتمل.');
    // A mismatch is the engine saying the item looks like a different family,
    // and that takes the full form. "Unverified" only means no automatic rule
    // exists for this family — most families have none — and the reviewer
    // pressing approve is the manual check it asks for.
    if (
      candidate.findings?.some((f) => f.code === 'FAMILY_COMPLIANCE_MISMATCH')
    )
      reasons.push('تتطلب ملاءمة العائلة مراجعة تفصيلية.');
    const compatibility = candidate.compatibilityEvaluation as {
      preDraft?: { blockers?: unknown[] };
    } | null;
    if (
      !compatibility?.preDraft ||
      !Array.isArray(compatibility.preDraft.blockers)
    )
      reasons.push('فحص التوافق ما اكتمل لهذا المرشح.');
    else if (compatibility.preDraft.blockers.length)
      // The question's page lists the blockers in their own panel.
      reasons.push('التوافق فيه موانع.');
    const gate = this.overlapGate(
      (candidate.findings ?? []) as ScreenFinding[],
    );
    // Set aside only when every overlap is acknowledgeable evidence: a proven
    // duplicate, a batch duplicate or unverifiable evidence keeps the reason.
    const acknowledgeableOnly =
      !gate.historicalDuplicates.length &&
      !gate.batchDuplicates.length &&
      !gate.unverifiable.length &&
      gate.required.length > 0;
    if (
      (gate.historicalDuplicates.length ||
        gate.batchDuplicates.length ||
        gate.unverifiable.length ||
        gate.required.length) &&
      !(options.overlapAside && acknowledgeableOnly)
    )
      reasons.push('التكرار أو التقاطع يتطلب مراجعة تفصيلية.');
    // Owner (2026-12-14): automated web-search contradictions (`CONTRADICTED` /
    // `fact_blocked`) never force the legacy 10-field Human Assessment &
    // Decision form — the reviewer looking at the question and its approved
    // photo is the authority and may approve in one click (`HUMAN_DIRECT_REVIEW`,
    // with `contradictionOverridden` still recorded in the approval audit).
    if (
      !options.mediaAside &&
      !failedOddPiece &&
      job &&
      !this.mediaReadiness(candidate, job).ready
    )
      reasons.push('الوسائط أو حقوقها غير جاهزة.');
    return reasons;
  }

  /**
   * The media actions one quick approval may take on the reviewer's behalf:
   * approving the image they are looking at, and acknowledging its unknown
   * rights. Null when media needs a decision a single click must not make —
   * a missing or rejected image, blocked rights, or an image a model saw the
   * answer written in.
   */
  private quickMediaSteps(
    candidate: PresentableCandidate,
    job: PresentableJob | null,
  ):
    | {
        steps: Array<{
          slotKey: string;
          review: boolean;
          acknowledgeRights: boolean;
        }>;
      }
    | { blocked: string } {
    if (!job) return { blocked: 'تعذر التحقق من هدف المرشح.' };
    const failedOddPiece = this.failedRequiredOddPieceSlot(candidate, job);
    if (failedOddPiece) {
      return {
        blocked: oddPieceMediaFailureLabel(failedOddPiece.failureReason),
      };
    }
    const readiness = this.mediaReadiness(candidate, job);
    if (readiness.ready) return { steps: [] };
    const steps = new Map<
      string,
      { slotKey: string; review: boolean; acknowledgeRights: boolean }
    >();
    for (const blocker of readiness.blockers) {
      const slot = (
        (candidate.mediaPlan ?? []) as unknown as CandidateMediaSlot[]
      ).find((entry) => entry.slotKey === blocker.slotKey);
      if (slot?.pendingFetch && !slot.asset?.url)
        return { blocked: 'الصوت في الطريق من جهازك؛ انتظره ثم اسمعه.' };
      if (!slot?.asset?.url || slot.status !== 'resolved')
        return {
          blocked:
            'ما فيه صورة مرفقة للسؤال؛ اختر من المقترحات أو ارفع صورة أول.',
        };
      if (blocker.code === 'MEDIA_FETCH_PENDING')
        return { blocked: 'المقطع الجديد في الطريق؛ انتظره ثم اسمعه.' };
      if (slot.visualCheck?.status === 'leaks')
        return { blocked: 'الصورة المرفقة عليها علامة إنها تكشف الإجابة.' };
      const step = steps.get(blocker.slotKey) ?? {
        slotKey: blocker.slotKey,
        review: false,
        acknowledgeRights: false,
      };
      // Uncleared rights stopped being a blocker on 2026-11-28 (owner): they
      // are a warning now, so no acknowledgment step is ever needed and a
      // web-search image no longer has to go to detailed review.
      if (blocker.code === 'MEDIA_REVIEW_REQUIRED') step.review = true;
      else return { blocked: `الوسائط تحتاج قرار تفصيلي (${blocker.code}).` };
      steps.set(blocker.slotKey, step);
    }
    return { steps: [...steps.values()] };
  }

  /**
   * The overlaps a «مو مكرر» approval would acknowledge, each with the
   * overlapping question's text. Empty unless every overlap finding is
   * acknowledgeable evidence — a proven duplicate, a batch duplicate or
   * unverifiable evidence never offers the button.
   */
  private notDuplicateSteps(
    candidate: PresentableCandidate,
    overlapTexts: ReadonlyMap<string, OverlapReferenceText>,
  ): Array<{
    fingerprint: string;
    code: string;
    reasonCode: string | null;
    reference: { kind: string; id: string };
    prompt: string | null;
    answer: string | null;
  }> {
    const gate = this.overlapGate(
      (candidate.findings ?? []) as ScreenFinding[],
    );
    if (
      gate.historicalDuplicates.length ||
      gate.batchDuplicates.length ||
      gate.unverifiable.length
    )
      return [];
    return gate.required.map((evidence) => {
      const text = overlapTexts.get(
        overlapReferenceKey(evidence.reference.kind, evidence.reference.id),
      );
      return {
        fingerprint: evidence.fingerprint,
        code: evidence.code,
        reasonCode: evidence.reasonCode,
        reference: { kind: evidence.reference.kind, id: evidence.reference.id },
        prompt: text?.prompt ?? null,
        answer: text?.answer ?? null,
      };
    });
  }

  /**
   * Reads the questions acknowledgeable overlap findings point at: ContentItems
   * for canonical references, candidates for candidate references. Two
   * queries for any number of candidates.
   */
  private async overlapReferenceTexts(
    candidates: PresentableCandidate[],
  ): Promise<Map<string, OverlapReferenceText>> {
    const itemIds = new Set<string>();
    const candidateIds = new Set<string>();
    for (const candidate of candidates) {
      for (const evidence of this.overlapGate(
        (candidate.findings ?? []) as ScreenFinding[],
      ).required) {
        const { kind, id } = evidence.reference;
        if (kind === 'CANONICAL_READY' || kind === 'CANONICAL_DRAFT')
          itemIds.add(id);
        else candidateIds.add(id);
      }
    }
    const texts = new Map<string, OverlapReferenceText>();
    if (!itemIds.size && !candidateIds.size) return texts;
    const validItemIds = [...itemIds].filter((id) =>
      Types.ObjectId.isValid(id),
    );
    const [items, siblings] = await Promise.all([
      validItemIds.length
        ? this.connection
            .model<ContentItem>(ContentItem.name)
            .find({ _id: { $in: validItemIds } })
            .select({ prompt: 1, answerPayload: 1, status: 1 })
            .lean()
            .exec()
        : Promise.resolve([]),
      candidateIds.size
        ? this.candidates
            .find({ candidateId: { $in: [...candidateIds] } })
            .select({ candidateId: 1, draft: 1 })
            .lean()
            .exec()
        : Promise.resolve([]),
    ]);
    for (const item of items as Array<{
      _id: unknown;
      status?: string;
      prompt?: { ar?: string };
      answerPayload?: unknown;
    }>) {
      const text = {
        prompt: item.prompt?.ar?.trim() || null,
        answer: answerLine(item.answerPayload),
      };
      for (const kind of ['CANONICAL_READY', 'CANONICAL_DRAFT'])
        texts.set(overlapReferenceKey(kind, String(item._id)), text);
    }
    for (const sibling of siblings as Array<{
      candidateId: string;
      draft?: { prompt?: { ar?: string }; answerPayload?: unknown } | null;
    }>) {
      const text = {
        prompt: sibling.draft?.prompt?.ar?.trim() || null,
        answer: answerLine(sibling.draft?.answerPayload),
      };
      for (const kind of ['APPROVED_CANDIDATE', 'BATCH_CANDIDATE'])
        texts.set(overlapReferenceKey(kind, sibling.candidateId), text);
    }
    return texts;
  }

  private assertQuickReview(
    candidate: EngineCandidateDocument,
    job: PresentableJob,
    options: { overlapAside?: boolean } = {},
  ) {
    const reasons = this.quickReviewReasons(candidate, job, null, options);
    if (reasons.length)
      throw new ConflictException({
        code: 'QUICK_REVIEW_INELIGIBLE',
        message: 'Detailed review is required',
        reasons,
      });
  }

  private computeReviewEligibility(
    candidate: PresentableCandidate,
    targetResolutionError: string | null = null,
    job: PresentableJob | null = null,
    overlapTexts: ReadonlyMap<string, OverlapReferenceText> = new Map(),
  ) {
    const reviewRevision = candidate.reviewRevision ?? 0;
    const reviewStatus = candidate.reviewStatus ?? 'pending';
    const published = Boolean(candidate.publishedContentItemId);
    const hasBlockingFindings = Boolean(
      !REVIEWABLE_PIPELINE_STATUSES.includes(
        (candidate.status ?? '') as never,
      ) ||
      candidate.findings?.some((finding) => finding.severity === 'blocking'),
    );
    const compatibilityBlockers =
      (
        candidate.compatibilityEvaluation as {
          preDraft?: {
            blockers?: Array<{ code?: string; message?: string }>;
          };
        } | null
      )?.preDraft?.blockers ?? [];

    const assessment = candidate.humanAssessment as {
      factualState?: string;
      assessedRevision?: number;
      evidence?: Array<{
        url?: string;
        title?: string;
        note?: string;
        claimIndex?: number;
        claimText?: string;
      }>;
    } | null;
    const assessedRevision =
      typeof assessment?.assessedRevision === 'number'
        ? assessment.assessedRevision
        : null;
    const assessmentCurrent =
      Boolean(assessment) &&
      (assessedRevision === reviewRevision ||
        (reviewStatus === 'approved' &&
          assessedRevision !== null &&
          assessedRevision <= reviewRevision));
    const assessmentStale =
      (Boolean(assessment) && !assessmentCurrent) ||
      (!assessment && Boolean(candidate.lastInvalidatedAssessments));

    const validEvidence = Array.isArray(assessment?.evidence)
      ? assessment.evidence.filter(
          (item) => typeof item?.url === 'string' && item.url.trim().length > 0,
        )
      : [];
    const evidenceCount = validEvidence.length;
    const hasClaimAssociatedEvidence = validEvidence.some(
      (item) =>
        (item.claimIndex !== undefined || Boolean(item.claimText?.trim())) &&
        `${item.title ?? ''} ${item.note ?? ''}`.trim().length >= 10,
    );
    const hasEditEvent = (candidate.reviewEvents ?? []).some(
      (event) => event.action === 'edited',
    );
    const factualState = assessment?.factualState ?? null;
    const autoFactState =
      (candidate.factVerification as { state?: string } | null)?.state ?? null;
    const isAutoContradicted =
      autoFactState === 'CONTRADICTED' || candidate.status === 'fact_blocked';

    const requiresFactualOverride =
      Boolean(assessmentCurrent) &&
      factualState !== null &&
      factualState !== 'SUPPORTED';

    const allowedFactualOverrideCodes: FactualOverrideCode[] = [];
    if (requiresFactualOverride) {
      if (factualState === 'CONTRADICTED' || isAutoContradicted) {
        if (evidenceCount > 0 && hasClaimAssociatedEvidence) {
          allowedFactualOverrideCodes.push('ACCEPTED_WITH_EVIDENCE');
        }
      } else {
        if (evidenceCount > 0) {
          allowedFactualOverrideCodes.push('ACCEPTED_WITH_EVIDENCE');
        }
        allowedFactualOverrideCodes.push('CLAIM_NOT_ANSWER_CRITICAL');
        if (hasEditEvent) {
          allowedFactualOverrideCodes.push('CLAIM_CORRECTED');
        }
      }
    }

    const approvalBlockers: string[] = [];
    if (searchNotFinished(candidate, job))
      approvalBlockers.push(SEARCH_REFUSALS.SEARCH_NOT_FINISHED);
    if (
      job?.mechanicKey === 'marhala' &&
      !isMarhalaDifficulty(
        (
          candidate.draft?.mechanicPayload as
            { marhalaDifficulty?: unknown } | undefined
        )?.marhalaDifficulty,
      )
    ) {
      approvalBlockers.push('بند الصعوبة ناقص أو غير صالح.');
    }
    if (published) {
      approvalBlockers.push('تم إنشاء المسودة القانونية لهذا المرشح مسبقًا.');
    }
    if (targetResolutionError) {
      approvalBlockers.push(
        `تعذر التحقق من الهدف القانوني (العالم/النطاق/الميكانيكا): ${targetResolutionError}`,
      );
    }
    if (hasBlockingFindings) {
      approvalBlockers.push(
        'يحتوي المرشح على ملاحظات فحص آلي مانعة (Blocking Findings)؛ يجب تعديله أولاً.',
      );
    }
    if (hasIncompleteHistoricalVerification(candidate.findings)) {
      approvalBlockers.push(
        'التحقق التاريخي من عدم التكرار غير مكتمل؛ يلزم إعادة فحص المرشح بنجاح قبل الاعتماد.',
      );
    }
    if (
      candidate.findings?.some((f) => f.code === 'FAMILY_COMPLIANCE_MISMATCH')
    ) {
      approvalBlockers.push(
        'المرشح يتعارض مع العائلة المحددة له (FAMILY_COMPLIANCE_MISMATCH)؛ يلزم تعديل محتوى المرشح ليتطابق مع العائلة قبل الاعتماد.',
      );
    }
    if (compatibilityBlockers.length > 0) {
      approvalBlockers.push(
        'يوجد تعارض في التوافق مع المحتوى القانوني (Compatibility Blockers).',
      );
    }
    if (!assessment) {
      approvalBlockers.push(
        assessmentStale
          ? 'تم إبطال التقييم السابق بعد تعديل جوهري؛ يجب حفظ تقييم بشري جديد للنسخة الحالية.'
          : 'يجب حفظ التقييم البشري (الحقائق والجودة) للنسخة الحالية قبل الاعتماد.',
      );
    } else if (assessedRevision !== reviewRevision) {
      approvalBlockers.push(
        'التقييم البشري الحالي لا يطابق رقم المراجعة الحالية؛ يلزم إعادة التقييم.',
      );
    } else if (
      (factualState === 'CONTRADICTED' || isAutoContradicted) &&
      !hasClaimAssociatedEvidence
    ) {
      approvalBlockers.push(
        'الحالة المتناقضة (CONTRADICTED) تتطلب إرفاق دليل مرتبط بالمعلومة مع ملاحظة توضيحية (10 أحرف على الأقل) أو تعديل المرشح.',
      );
    } else if (factualState === 'SUPPORTED' && isAutoContradicted) {
      approvalBlockers.push(
        'التحقق الآلي وجد تناقضًا مع المصادر (CONTRADICTED)؛ لا يمكن اعتماد المرشح كـ SUPPORTED مباشرة. يلزم تعديل المرشح لتصحيح المعلومة أو اعتماد تجاوز استثنائي مبني على دليل (ACCEPTED_WITH_EVIDENCE).',
      );
    }

    const mediaReadiness = this.mediaReadiness(candidate, job);
    // One actionable line per media blocker. Before approval they block
    // approval; after it (rights can change), they block draft creation.
    const mediaBlockerLines = mediaReadiness.blockers.map(mediaBlockerLine);
    if (reviewStatus !== 'approved')
      approvalBlockers.push(...mediaBlockerLines);

    const canApprove =
      !published &&
      reviewStatus !== 'approved' &&
      approvalBlockers.length === 0;
    // Mirrors assertDraftCreationSafety's provenance and revision rules so the
    // reported eligibility never promises a DRAFT the server will refuse. This
    // adds no rule: it only reports the existing ones. Overlap evidence is not
    // reported here, because it is re-derived freshly inside the transaction.
    const draftBlockers: string[] = [];
    if (reviewStatus === 'approved' && !published) {
      const decisionRevision = (
        candidate.reviewDecision as { revision?: unknown } | null
      )?.revision;
      if (
        !hasTrustedCandidateApproval(
          candidate as unknown as Partial<EngineCandidateDocument>,
        )
      ) {
        draftBlockers.push(
          'لا يمكن إنشاء المسودة: بيانات اعتماد المراجع غير موثوقة أو غير مكتملة (Untrusted approval)؛ يلزم اعتماد بشري جديد.',
        );
      } else if (
        typeof decisionRevision === 'number' &&
        !isApprovalValidAtRevision(
          candidate as unknown as Partial<EngineCandidateDocument>,
          reviewRevision,
        )
      ) {
        draftBlockers.push(
          'لا يمكن إنشاء المسودة: تغيّر رقم المراجعة بعد الاعتماد (مثلاً بإعادة فحص التكرار)، فأصبح قرار الاعتماد قديماً (Stale approval)؛ يلزم تقييم واعتماد جديدان للنسخة الحالية.',
        );
      }
    }

    if (reviewStatus === 'approved' && !published) {
      draftBlockers.push(...mediaBlockerLines);
    }

    const canCreateDraft =
      !published &&
      reviewStatus === 'approved' &&
      !targetResolutionError &&
      !hasBlockingFindings &&
      !hasIncompleteHistoricalVerification(candidate.findings) &&
      !candidate.findings?.some(
        (f) => f.code === 'FAMILY_COMPLIANCE_MISMATCH',
      ) &&
      compatibilityBlockers.length === 0 &&
      mediaReadiness.ready &&
      draftBlockers.length === 0;

    return {
      assessmentCurrent,
      assessmentStale,
      evidenceCount,
      requiresFactualOverride,
      allowedFactualOverrideCodes,
      canApprove,
      canCreateDraft,
      approvalBlockers,
      draftBlockers,
      mediaReadiness,
      quickReview: (() => {
        const failedOddPiece = this.failedRequiredOddPieceSlot(candidate, job);
        const reasons = this.quickReviewReasons(
          candidate,
          job,
          targetResolutionError,
        );
        const media = this.quickMediaSteps(candidate, job);
        const textReasons = this.quickReviewReasons(
          candidate,
          job,
          targetResolutionError,
          { mediaAside: true },
        );
        const steps = 'steps' in media ? media.steps : [];
        const eligibleWithMediaSteps =
          reasons.length > 0 && textReasons.length === 0 && steps.length > 0;
        // «مو مكرر»: the overlap is acknowledgeable and is the only thing
        // (besides media steps the UI already takes) between this candidate
        // and a quick approval. Each step carries the overlapping question, so
        // the reviewer decides with it in view; without its text, no button.
        const notDuplicateSteps = this.notDuplicateSteps(
          candidate,
          overlapTexts,
        );
        const notDuplicateReasons = notDuplicateSteps.length
          ? this.quickReviewReasons(candidate, job, targetResolutionError, {
              mediaAside: true,
              overlapAside: true,
            })
          : [];
        const eligibleWithNotDuplicate =
          notDuplicateSteps.length > 0 &&
          notDuplicateSteps.every((step) => step.prompt !== null) &&
          notDuplicateReasons.length === 0 &&
          !('blocked' in media);
        return {
          eligible: reasons.length === 0,
          reasons:
            'blocked' in media
              ? failedOddPiece
                ? [media.blocked, ...textReasons]
                : [...textReasons, media.blocked]
              : reasons,
          eligibleWithMediaSteps,
          mediaSteps: steps,
          eligibleWithNotDuplicate,
          notDuplicateSteps,
        };
      })(),
    };
  }

  private present(
    candidate: PresentableCandidate,
    job?: PresentableJob,
    targetResolutionError: string | null = null,
    overlapTexts: ReadonlyMap<string, OverlapReferenceText> = new Map(),
  ) {
    return {
      ...candidate,
      id: String(candidate._id),
      _id: undefined,
      reviewRevision: candidate.reviewRevision ?? 0,
      reviewStatus: candidate.reviewStatus ?? 'pending',
      lastInvalidatedAssessments: candidate.lastInvalidatedAssessments ?? null,
      mediaPlan: withVoiceClipMarks(candidate.mediaPlan, candidate.authoring),
      mediaReviewRevision: candidate.mediaReviewRevision ?? 0,
      mediaEvents: candidate.mediaEvents ?? [],
      // Every screen that can accept a question warns with it first.
      searchContradiction: searchContradictionOf(candidate),
      checkNotes: checkNotesOf(candidate),
      reviewEligibility: this.computeReviewEligibility(
        candidate,
        targetResolutionError,
        job ?? null,
        overlapTexts,
      ),
      job: job
        ? {
            id: String(job._id),
            mechanicKey: job.mechanicKey,
            worldKey: job.worldKey,
            scopeKey: job.scopeKey,
            status: job.status,
            specVersion: job.specVersion ?? null,
          }
        : null,
    };
  }
}
