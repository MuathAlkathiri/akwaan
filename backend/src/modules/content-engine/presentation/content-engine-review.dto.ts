import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import {
  MEDIA_FETCH_FAILURE_REASONS,
  type MediaFetchFailureReason,
} from '../domain/candidate-media-plan';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class ReviewCandidateQueryDto {
  @IsOptional() @IsString() jobId?: string;
  @IsOptional() @IsString() worldKey?: string;
  @IsOptional() @IsString() scopeKey?: string;
  @IsOptional() @IsString() status?: string;
}

export class InboxQueryDto {
  @IsOptional() @IsString() worldKey?: string;
  @IsOptional() @IsString() mechanicKey?: string;
}

/** `ids=a,b`: a few cards of the inbox queue, in the order asked. */
export class InboxCardsQueryDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value
          .split(',')
          .map((id) => id.trim())
          .filter(Boolean)
      : value,
  )
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @IsString({ each: true })
  ids!: string[];
}

export class CandidateEditDto {
  @IsInt() @Min(0) expectedRevision!: number;
  @IsObject() draft!: Record<string, unknown>;
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  factualClaims!: string[];
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  explanation!: string;
}

export class ReviewEvidenceDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  claimIndex?: number;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(500)
  claimText?: string;

  @Transform(trimString)
  @IsUrl({ require_protocol: true })
  @MaxLength(2000)
  url!: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class QualityRubricDto {
  @IsInt() @Min(1) @Max(5) correctness!: number;
  @IsInt() @Min(1) @Max(5) mechanicFit!: number;
  @IsInt() @Min(1) @Max(5) clarity!: number;
  @IsInt() @Min(1) @Max(5) multiplayerFit!: number;
  @IsInt() @Min(1) @Max(5) originality!: number;
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  explanation!: string;
}

export class CandidateAssessmentDto {
  @IsInt() @Min(0) expectedRevision!: number;
  @IsIn(['SUPPORTED', 'UNSUPPORTED', 'CONTRADICTED', 'UNRESOLVED'])
  factualState!: 'SUPPORTED' | 'UNSUPPORTED' | 'CONTRADICTED' | 'UNRESOLVED';
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  factualExplanation!: string;
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ReviewEvidenceDto)
  evidence!: ReviewEvidenceDto[];
  @ValidateNested() @Type(() => QualityRubricDto) quality!: QualityRubricDto;
}

/**
 * R4-A: one reviewer acknowledgment of a POTENTIAL_OVERLAP finding. The
 * fingerprint is only ever accepted when it exactly matches evidence the server
 * recomputes inside the approval transaction.
 */
export class OverlapAcknowledgmentDto {
  @IsString()
  @Matches(/^ovl1:[0-9a-f]{64}$/)
  fingerprint!: string;
}

export class CandidateApprovalDto {
  @IsInt() @Min(0) expectedRevision!: number;
  /** Explicit consent to the READY publication workflow, never implied for legacy clients. */
  @IsOptional()
  @IsBoolean()
  readyPublicationAuthorized?: boolean;
  /**
   * The page drew what the search found against the question beside this tap.
   * Never implied: a page that does not send it did not show it.
   */
  @IsOptional()
  @IsBoolean()
  searchContradictionShown?: boolean;
  /** «عجبني»: a tap of its own on this question, never implied. */
  @IsOptional()
  @IsBoolean()
  favourite?: boolean;
  @IsOptional()
  @IsIn(['HUMAN_DIRECT_REVIEW'])
  assessmentBasis?: 'HUMAN_DIRECT_REVIEW';
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(2000)
  explanation?: string;
  @IsOptional()
  @IsIn([
    'ACCEPTED_WITH_EVIDENCE',
    'CLAIM_NOT_ANSWER_CRITICAL',
    'CLAIM_CORRECTED',
  ])
  factualOverrideCode?:
    'ACCEPTED_WITH_EVIDENCE' | 'CLAIM_NOT_ANSWER_CRITICAL' | 'CLAIM_CORRECTED';
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(2000)
  factualOverrideExplanation?: string;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => OverlapAcknowledgmentDto)
  overlapAcknowledgments?: OverlapAcknowledgmentDto[];
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(120)
  reassignedFamilyKey?: string;
}

export class CandidateRejectionDto {
  @IsInt() @Min(0) expectedRevision!: number;
  @IsIn([
    'FACTUAL_ERROR',
    'UNSUPPORTED_CLAIM',
    'MECHANIC_MISMATCH',
    'SCOPE_MISMATCH',
    'DUPLICATE',
    'LOW_QUALITY',
    'UNSAFE_OR_INAPPROPRIATE',
    'OTHER',
  ])
  reasonCode!: string;
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(2000)
  explanation?: string;
  /** The owner's own words beside a one-tap reason. */
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(300)
  note?: string;
  /** The question's songs, by store track, never to be used again. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(4)
  @IsInt({ each: true })
  blockSongs?: number[];
}

export class CreateCandidateDraftDto {
  @IsInt() @Min(0) expectedRevision!: number;
  /**
   * The page drew what the search found against the question beside this tap.
   * Never implied: a page that does not send it did not show it.
   */
  @IsOptional()
  @IsBoolean()
  searchContradictionShown?: boolean;
}

export class CandidateFavouriteDto {
  @IsBoolean() favourite!: boolean;
}

export class BulkApproveAndPublishItemDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  candidateId!: string;

  @IsInt()
  @Min(0)
  expectedRevision!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  mediaReviewRevision?: number;

  @IsOptional()
  @IsBoolean()
  approveComposerMedia?: boolean;

  /**
   * The page drew what the search found against the question beside this tap.
   * Never implied: a page that does not send it did not show it.
   */
  @IsOptional()
  @IsBoolean()
  searchContradictionShown?: boolean;
  /** «عجبني»: a tap of its own on this question, never implied. */
  @IsOptional()
  @IsBoolean()
  favourite?: boolean;
}

export class BulkApproveAndPublishDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => BulkApproveAndPublishItemDto)
  candidates!: BulkApproveAndPublishItemDto[];
}

/**
 * §30.22 media-review actions. The slot key is a route parameter validated
 * against the media-requirements registry; every action is CAS'd on
 * `mediaReviewRevision`, never on the text `reviewRevision`, so a media
 * decision cannot invalidate a factual or quality assessment.
 */
export class CandidateMediaReviewDto {
  @IsInt() @Min(0) expectedMediaReviewRevision!: number;
  @IsIn(['approved', 'rejected'])
  status!: 'approved' | 'rejected';
  @IsOptional()
  @IsIn([
    'WRONG_SUBJECT',
    'ANSWER_LEAKAGE',
    'LOW_QUALITY',
    'WRONG_FRAMING',
    'UNSAFE_OR_INAPPROPRIATE',
    'OTHER',
  ])
  reasonCode?: string;
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(2000)
  explanation?: string;
}

/**
 * Accepts an asset whose rights are not CLEARED. It records who accepted what;
 * it never changes the rights record, which stays the job of `media-rights`.
 */
export class CandidateMediaRightsAcknowledgementDto {
  @IsInt() @Min(0) expectedMediaReviewRevision!: number;
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  note!: string;
}

/**
 * Multipart fields sent with an uploaded replacement asset. Multipart values
 * arrive as strings, so the revision is coerced before validation. No URL,
 * filename or alt text is accepted: the stored asset's identity comes only
 * from its verified bytes.
 */
export class CandidateMediaAttachDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  expectedMediaReviewRevision!: number;

  /**
   * For bytes cut out of an image the slot already proposed — a crest cropped
   * away from the club name written beside it.
   *
   * Without it a crop arrives as an anonymous admin upload and its origin is
   * lost, which is exactly what a rights record needs. The URL only *names* a
   * stored suggestion, as in `CandidateMediaSuggestionDto`: one that is not on
   * this slot is refused, so a client can never write an origin of its own
   * invention into the record.
   */
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  derivedFromUrl?: string;

  /**
   * For a fetched recording that is only a window of its source: the second of
   * the source the file begins at. The reviewer's start is read against it.
   */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(3600)
  sectionStartSeconds?: number;
}

/** The pairing code `--link` prints: the SHA-256 of the service's token. */
export class MediaFetchLinkDto {
  @Transform(trimString)
  @IsString()
  @Matches(/^[a-f0-9]{64}$/, {
    message: 'رمز الربط غير صحيح؛ انسخه كامل من الجهاز.',
  })
  code!: string;
}

/**
 * The fetch tool saying it could not bring a chosen clip. `downloadUrl` names
 * the choice it tried, so a report cannot cancel a newer one.
 */
export class CandidateMediaFetchFailureDto {
  @IsInt() @Min(0) expectedMediaReviewRevision!: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  downloadUrl!: string;

  @IsIn(MEDIA_FETCH_FAILURE_REASONS)
  reason!: MediaFetchFailureReason;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(300)
  detail?: string;
}

/**
 * A voice clip the owner's fetch tool cut from one of the slot's YouTube
 * results (multipart, so numbers arrive as strings). `derivedFromUrl` names
 * the result; one the slot never offered is refused.
 */
export class PreparedClipUploadDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  expectedMediaReviewRevision!: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  derivedFromUrl!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(3600)
  startSeconds!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(60)
  seconds!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(50)
  rank!: number;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(300)
  transcript?: string;
}

export class PreparedClipNoteDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  videoId!: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  note!: string;
}

/** The fetch tool finished preparing a slot; `notes` say why a result gave no clip. */
export class PreparedClipsDoneDto {
  @IsInt() @Min(0) expectedMediaReviewRevision!: number;

  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => PreparedClipNoteDto)
  notes!: PreparedClipNoteDto[];
}

/** The reviewer's pick among the slot's prepared clips, named by its stored URL. */
export class PreparedClipChooseDto {
  @IsInt() @Min(0) expectedMediaReviewRevision!: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  audioUrl!: string;
}

/**
 * Choosing one of the images discovery already proposed for a slot. The URL
 * only *names* which stored suggestion is meant: one that is not on the slot
 * is refused, so the client can never make the server fetch an address of its
 * own choosing.
 */
export class CandidateMediaSuggestionDto {
  @IsInt() @Min(0) expectedMediaReviewRevision!: number;
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  downloadUrl!: string;

  /**
   * For a clip fetched elsewhere (YouTube): the second the clip starts at,
   * when the reviewer wants a part other than the one the server would find.
   */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0)
  @Max(3600)
  startSeconds?: number;

  /** How long the clip is, when the reviewer set its end as well. */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(1)
  @Max(30)
  durationSeconds?: number;
}
