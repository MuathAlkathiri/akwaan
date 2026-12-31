import { familyModalityOf } from './content-engine-review.service';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { noteStatesUsableLicence } from '../domain/media-discovery';
import { TRAVEL_CALL_IMAGE_SLOT } from '../domain/media-requirements';
import { AuthenticatedUser } from '../../auth/auth.types';
import { MediaRightsService } from '../../media-rights/application/media-rights.service';
import {
  acknowledgeMediaRights,
  CandidateMediaEvent,
  CandidateMediaRights,
  CandidatePreparedClip,
  CandidateMediaSlot,
  CandidateMediaSuggestion,
  CandidateMediaTransitionError,
  ENGINE_LISTEN,
  recordMediaReview,
  replaceMediaSlotAsset,
  requestMediaSlotFetch,
  withLiveRights,
  withPreparedClip,
} from '../domain/candidate-media-plan';
import {
  familyImageAcquisitionOf,
  MediaSlotRequirement,
  resolveMediaRequirements,
} from '../domain/media-requirements';
import {
  audioIntentOf,
  isVoiceClipIntent,
  mediaIntentOf,
} from '../domain/candidate-media-intent';
import { isMediaFetchService } from '../domain/media-fetch-actor';
import { REVIEWABLE_PIPELINE_STATUSES } from '../domain/content-engine.constants';
import {
  AudioTrimmerService,
  SilentClipError,
} from '../infrastructure/audio-trimmer.service';
import {
  YOUTUBE_AUDIO_PROVIDER,
  YOUTUBE_LICENCE_NOTE,
  youtubeVideoIdOf,
} from '../infrastructure/youtube-song-search.provider';
import { MediaAudioCheckService } from './media-audio-check.service';
import { BOMB_MAX_CLIP_SECONDS } from '../../world-content/domain/bomb-content.policy';
import { cutSongOpening } from './song-opening-cutter';
import { EngineImageIngestionService } from '../infrastructure/engine-image-ingestion.service';
import { EngineAudioIngestionService } from '../infrastructure/engine-audio-ingestion.service';
import {
  MYINSTANTS_AUDIO_PROVIDER,
  MyInstantsAudioDiscoveryProvider,
} from '../infrastructure/myinstants-audio.discovery';
import { EngineCandidateDocument } from '../schemas/engine-candidate.schema';
import { EngineJobDocument } from '../schemas/engine-job.schema';
import {
  CandidateMediaAttachDto,
  CandidateMediaFetchFailureDto,
  CandidateMediaReviewDto,
  CandidateMediaRightsAcknowledgementDto,
  CandidateMediaSuggestionDto,
  PreparedClipChooseDto,
  PreparedClipsDoneDto,
  PreparedClipUploadDto,
} from '../presentation/content-engine-review.dto';
import { ContentEngineReviewService } from './content-engine-review.service';

export interface UploadedCandidateMediaFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const SLOT_KEY = /^[a-z0-9][a-z0-9-]{0,63}$/;

/** Failure reasons that mean the bytes were bad, not that storage was. */
const STORAGE_FAILURES = new Set([
  'STORAGE_NOT_DURABLE',
  'STORAGE_LOCAL_WRITE_FAILED',
  'STORAGE_MIRROR_WRITE_FAILED',
]);

/** A fetched recording's clip length when the question sets none. */
const FETCHED_CLIP_SECONDS = 20;
/**
 * A game sound from YouTube (`game-youtube`): an announcer line, a voice line
 * or a theme's opening bars, starting at the reviewer's second. Long enough to
 * recognise, short enough not to run into the next line.
 */
const GAME_SOUND_CLIP_SECONDS = 8;
/** How far past a recording's real end a chosen window may reach. */
const RECORDING_END_SLACK_SECONDS = 0.75;
/** An MP3 plays a frame or two longer than what was cut into it. */
const MP3_PADDING_SECONDS = 0.15;
const hundredth = (seconds: number): number => Math.round(seconds * 100) / 100;
/** A prepared voice clip is cut to 8 s; anything much longer is not one. */
const PREPARED_CLIP_MAX_SECONDS = 12;
/** YouTube results the fetch tool prepares clips from, per slot. */
const PREPARED_VIDEOS_PER_SLOT = 3;
/** One voice slot the fetch tool should prepare clips for. */
export interface PendingVoicePreparation {
  candidateId: string;
  jobId: string;
  slotKey: string;
  title: string;
  expectedMediaReviewRevision: number;
  videos: {
    videoId: string;
    downloadUrl: string;
    title: string;
    seconds: number | null;
  }[];
}
/** Voice slots handed to the fetch tool per request. */
const MAX_PENDING_VOICE_PREPARATIONS = 50;
/** Candidates read per store round trip while looking for voice slots. */
const VOICE_PREPARATION_BATCH = 200;
/** Candidates read at most per request, so a huge backlog stays cheap. */
const MAX_VOICE_PREPARATION_SCAN = 2000;

/**
 * Admin media actions on an Engine candidate (roadmap §30.22, Phase 3A).
 *
 * Every action:
 * - targets a slot the media-requirements registry declares for the
 *   candidate's own job target — never a slot the caller invents;
 * - is refused once the candidate is text-approved, rejected or published
 *   (approval already required ready media, and the approved content includes
 *   it; to change media after approval, a text edit first voids the approval);
 * - is CAS'd on `mediaReviewRevision`, and touches only media fields — never
 *   `reviewRevision`, `humanAssessment`, `reviewDecision` or `reviewEvents`.
 *
 * Attaching stores verified bytes through the canonical ingestion and storage
 * services. No URL is ever taken from the client.
 */
@Injectable()
export class CandidateMediaReviewService {
  constructor(
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates: Model<EngineCandidateDocument>,
    @InjectModel(EngineJobDocument.name)
    private readonly jobs: Model<EngineJobDocument>,
    private readonly ingestion: EngineImageIngestionService,
    private readonly review: ContentEngineReviewService,
    @Optional() private readonly mediaRights?: MediaRightsService,
    @Optional() private readonly audio?: EngineAudioIngestionService,
    @Optional() private readonly myInstants?: MyInstantsAudioDiscoveryProvider,
    @Optional() private readonly trimmer?: AudioTrimmerService,
    @Optional() private readonly audioCheck?: MediaAudioCheckService,
  ) {}

  async attachUpload(
    candidateId: string,
    slotKey: string,
    dto: CandidateMediaAttachDto,
    file: UploadedCandidateMediaFile | undefined,
    actor: AuthenticatedUser,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException({
        code: 'MEDIA_ASSET_REQUIRED',
        message: 'A media file is required',
      });
    }
    const { candidate, requirement } = await this.target(candidateId, slotKey);
    if (requirement.uploadUnsupportedReason) {
      throw new BadRequestException({
        code: 'MEDIA_SLOT_UPLOAD_UNSUPPORTED',
        message: `Slot "${slotKey}" cannot be filled by upload yet (${requirement.uploadUnsupportedReason})`,
        reason: requirement.uploadUnsupportedReason,
      });
    }
    if (!requirement.acquisition.includes('upload')) {
      throw new BadRequestException({
        code: 'MEDIA_ACQUISITION_NOT_ALLOWED',
        message: `Slot "${slotKey}" does not accept an uploaded asset`,
      });
    }
    this.assertExpectedRevision(candidate, dto.expectedMediaReviewRevision);

    // The fetch service answers a request; it never fills a slot by itself.
    if (
      isMediaFetchService(actor) &&
      (!dto.derivedFromUrl ||
        this.state(candidate).mediaPlan.find(
          (entry) => entry.slotKey === slotKey,
        )?.pendingFetch?.downloadUrl !== dto.derivedFromUrl)
    ) {
      throw new ConflictException({
        code: 'MEDIA_FETCH_NOT_PENDING',
        message: 'This slot is not waiting for that recording',
      });
    }

    // A crop keeps its origin. The reviewer cuts a crest away from the club
    // name printed beside it, and what reaches here is new bytes — anonymous
    // unless the client says which proposed image they came out of. The URL is
    // checked against this slot's own suggestions, so the record cannot be
    // made to name an address nobody proposed.
    let derivedFrom: string | undefined;
    if (dto.derivedFromUrl) {
      const slot = this.state(candidate).mediaPlan.find(
        (entry) => entry.slotKey === slotKey,
      );
      const known = (slot?.suggestions ?? []).some(
        (suggestion) => suggestion.downloadUrl === dto.derivedFromUrl,
      );
      if (!known) {
        throw new BadRequestException({
          code: 'MEDIA_DERIVED_SOURCE_UNKNOWN',
          message: 'derivedFromUrl must name a file this slot proposed',
        });
      }
      derivedFrom = dto.derivedFromUrl;
    }

    // Bytes are verified and stored (content-addressed, mirrored) before any
    // candidate write. If the write then loses a race, the stored file is a
    // harmless shared object that a retry reuses.
    if (
      requirement.mediaType === 'audio' &&
      !['audio/mpeg', 'audio/wav', 'audio/x-wav'].includes(file.mimetype)
    ) {
      throw new BadRequestException({
        code: 'MEDIA_TYPE_MISMATCH',
        message: 'Audio slots accept MP3 or WAV files only',
      });
    }
    if (requirement.mediaType === 'audio' && !this.audio) {
      throw new ServiceUnavailableException({
        code: 'AUDIO_INGESTION_UNAVAILABLE',
        message: 'Audio ingestion is not configured',
      });
    }
    // A recording the fetch tool brought from YouTube is the song at length:
    // the clip is cut out of it here, by the same rule as a store preview.
    const fetched =
      requirement.mediaType === 'audio' && youtubeVideoIdOf(derivedFrom)
        ? await this.cutFetchedRecording(
            candidate,
            slotKey,
            derivedFrom!,
            file.buffer,
            dto.sectionStartSeconds ?? 0,
            actor,
          )
        : null;
    if (
      requirement.mediaType === 'audio' &&
      audioIntentOf(candidate.authoring, slotKey)?.storedClip
    ) {
      await this.assertBombClipLength(fetched?.clip ?? file.buffer);
    }
    const pinned = audioIntentOf(candidate.authoring, slotKey)?.pinnedClip;
    // The answer is this recording's length: no other sound can stand here.
    if (pinned?.revealSeconds && !fetched) throw this.soundIsFixed();
    const wholeSound =
      pinned?.revealSeconds && fetched
        ? await this.splitRevealSound(fetched.clip, pinned)
        : null;
    const clipBytes = wholeSound?.opening ?? fetched?.clip ?? file.buffer;
    const ingested =
      requirement.mediaType === 'audio'
        ? await this.audio!.ingestBytes(clipBytes)
        : await this.ingestion.ingestBytes({
            bytes: file.buffer,
            acquisition: 'upload',
            provenance: { provider: 'admin-upload' },
          });
    if (ingested.status !== 'resolved') {
      const body = {
        code: ingested.failureReason,
        message: ingested.detail,
      };
      if (STORAGE_FAILURES.has(ingested.failureReason)) {
        throw new ServiceUnavailableException(body);
      }
      throw new UnprocessableEntityException(body);
    }

    const rights = await this.liveRights(ingested.asset.url, ingested.rights);
    const next = this.transition(() =>
      replaceMediaSlotAsset(this.state(candidate), {
        requirement,
        expectedMediaReviewRevision: dto.expectedMediaReviewRevision,
        asset: ingested.asset,
        // The origin is the reviewer's statement about bytes they cut, not
        // something the ingestion layer observed, so it is recorded here
        // rather than relied on to come back out of the ingest.
        provenance: {
          ...ingested.provenance,
          ...(fetched
            ? {
                acquisition: 'retrieve' as const,
                provider: YOUTUBE_AUDIO_PROVIDER,
                sourceUrl: derivedFrom,
                licenceNote: `${YOUTUBE_LICENCE_NOTE} · ${fetched.title} · from ${fetched.startSeconds}s, ${fetched.seconds}s`,
                clip: {
                  startSeconds: fetched.startSeconds,
                  durationSeconds: pinned?.revealSeconds
                    ? pinned.durationSeconds
                    : fetched.seconds,
                },
              }
            : {}),
          actorId: actor.id,
          ...(derivedFrom ? { derivedFromUrl: derivedFrom } : {}),
        },
        rights,
      }),
    );
    const event = this.event('media_attached', [slotKey], actor, candidate, {
      mediaReviewRevision: next.mediaReviewRevision,
      details: {
        asset: ingested.asset,
        storage: ingested.storage,
        rightsStatus: rights.status,
        // What the replacement withdrew, so the history explains why an
        // earlier approval or acknowledgment no longer counts.
        superseded: next.previous
          ? {
              assetUrl: next.previous.asset?.url ?? null,
              reviewStatus: next.previous.review?.status ?? null,
              rightsAcknowledged: Boolean(next.previous.rightsAcknowledgement),
            }
          : null,
      },
    });
    // A fetched clip can be the wrong recording: the other results stay on
    // offer so the reviewer can choose again without a new search.
    const kept = fetched ? (next.previous?.suggestions ?? null) : null;
    let attached = {
      mediaPlan: kept
        ? next.mediaPlan.map((entry) =>
            entry.slotKey === slotKey ? { ...entry, suggestions: kept } : entry,
          )
        : next.mediaPlan,
      mediaReviewRevision: next.mediaReviewRevision,
    };
    // The reviewer listened on YouTube and said where the clip starts: that
    // was the decision, so the clip is approved as it lands (owner,
    // 2026-12-11). A start the server or the model found waits for a listen.
    // The catalog's sound was timed by eye on its waveform, so it waits too.
    if (fetched?.reviewerChoseStart && !wholeSound) {
      attached = this.transition(() =>
        recordMediaReview(attached, {
          slotKey,
          expectedMediaReviewRevision: attached.mediaReviewRevision,
          status: 'approved',
          explanation: `Chosen on YouTube with a start of ${fetched.startSeconds}s`,
          // The decision is whoever chose the start, not who carried the file.
          actorId: isMediaFetchService(actor) ? fetched.chosenBy : actor.id,
          actorEmail: actor.email,
          at: new Date(),
        }),
      );
    }
    await this.write(candidate, {
      textRevisionMustMatch: true,
      set: {
        mediaPlan: attached.mediaPlan,
        mediaReviewRevision: attached.mediaReviewRevision,
        // The draft field the gate checks; only ever written from a stored
        // asset, and in exactly the canonical `ContentAssetDto` shape, which
        // draft creation validates with `forbidNonWhitelisted`. Type and
        // dimensions stay on the slot's asset record.
        [`draft.${requirement.targetPath}`]: {
          type: requirement.mediaType,
          assets: [{ url: ingested.asset.url }],
        },
        ...(wholeSound
          ? {
              'draft.revealMedia': {
                type: 'audio',
                assets: [
                  { url: wholeSound.url, durationMs: wholeSound.durationMs },
                ],
              },
            }
          : {}),
      },
      event,
    });
    return this.review.detail(candidateId);
  }

  /**
   * Replace the slot's image with one of the alternatives discovery stored on
   * it. Same path as an upload from here on: verified bytes, a fresh review,
   * rights starting from what the rights record says.
   */
  async attachSuggestion(
    candidateId: string,
    slotKey: string,
    dto: CandidateMediaSuggestionDto,
    actor: AuthenticatedUser,
  ) {
    const { candidate, requirement } = await this.target(candidateId, slotKey);
    const isImageRetrieve =
      requirement.mediaType === 'image' &&
      requirement.acquisition.includes('retrieve');
    const isAudioSlot = requirement.mediaType === 'audio';
    const pinned = audioIntentOf(candidate.authoring, slotKey)?.pinnedClip;
    if (
      pinned?.revealSeconds &&
      (dto.startSeconds !== pinned.startSeconds ||
        dto.durationSeconds !== pinned.revealSeconds)
    )
      throw this.soundIsFixed();
    const picture = mediaIntentOf(candidate.authoring, slotKey);
    if (picture?.exactPicture && dto.downloadUrl !== picture.pinned?.url)
      throw new BadRequestException({
        code: 'PICTURE_IS_FIXED',
        message: 'العدد محسوب من صورة وحدة بعينها، فما تتبدل بصورة ثانية.',
      });
    if (!isImageRetrieve && !isAudioSlot) {
      throw new BadRequestException({
        code: 'MEDIA_ACQUISITION_NOT_ALLOWED',
        message: `Slot "${slotKey}" does not accept a retrieved suggestion`,
      });
    }
    this.assertExpectedRevision(candidate, dto.expectedMediaReviewRevision);
    const slot = this.state(candidate).mediaPlan.find(
      (entry) => entry.slotKey === slotKey,
    );
    const suggestions = slot?.suggestions ?? [];
    const chosen = suggestions.find(
      (suggestion) => suggestion.downloadUrl === dto.downloadUrl,
    );
    if (!chosen) {
      throw new BadRequestException({
        code: 'MEDIA_SUGGESTION_UNKNOWN',
        message: 'That asset is not one of the suggestions on this slot',
      });
    }

    // رسالة من المسافر: only a photo with a stated licence, and what the look
    // found in it (the place's name, some writing) stays on it.
    const placePhoto = slotKey === TRAVEL_CALL_IMAGE_SLOT;
    if (placePhoto && !noteStatesUsableLicence(chosen.licenceNote)) {
      throw new BadRequestException({
        code: 'MEDIA_LICENCE_NOT_STATED',
        message: 'هذي الصورة رخصتها أو اسم مصورها مو مكتوب. اختر غيرها.',
      });
    }

    if (isAudioSlot && chosen.provider === YOUTUBE_AUDIO_PROVIDER) {
      return this.requestFetch(candidate, slotKey, chosen, dto, actor);
    }

    let ingested:
      | Awaited<ReturnType<EngineImageIngestionService['ingestRemote']>>
      | Awaited<ReturnType<EngineAudioIngestionService['ingestBytes']>>;
    if (isAudioSlot) {
      if (
        chosen.mediaType !== 'audio' ||
        chosen.provider !== MYINSTANTS_AUDIO_PROVIDER
      ) {
        throw new BadRequestException({
          code: 'MEDIA_ACQUISITION_NOT_ALLOWED',
          message: `Slot "${slotKey}" does not support server-side fetch for provider "${chosen.provider}"`,
        });
      }
      if (!this.audio || !this.myInstants) {
        throw new ServiceUnavailableException({
          code: 'AUDIO_INGESTION_UNAVAILABLE',
          message: 'Audio ingestion is not configured',
        });
      }
      let bytes: Buffer;
      try {
        bytes = await this.myInstants.fetchAudioBytes(chosen.downloadUrl);
      } catch (error) {
        throw new UnprocessableEntityException({
          code: 'AUDIO_DOWNLOAD_FAILED',
          message: error instanceof Error ? error.message : String(error),
        });
      }
      const audioResult = await this.audio.ingestBytes(bytes);
      ingested =
        audioResult.status === 'resolved'
          ? {
              ...audioResult,
              provenance: {
                ...audioResult.provenance,
                acquisition: 'retrieve',
                provider: chosen.provider,
                sourceUrl: chosen.downloadUrl,
                licenceNote: chosen.licenceNote,
              },
            }
          : audioResult;
    } else {
      ingested = await this.ingestion.ingestRemote({
        url: chosen.downloadUrl,
        provenance: {
          provider: chosen.provider,
          licenceNote: chosen.licenceNote,
        },
      });
    }
    if (ingested.status !== 'resolved') {
      const body = { code: ingested.failureReason, message: ingested.detail };
      if (STORAGE_FAILURES.has(ingested.failureReason)) {
        throw new ServiceUnavailableException(body);
      }
      throw new UnprocessableEntityException(body);
    }

    const rights = await this.liveRights(ingested.asset.url, ingested.rights);
    const next = this.transition(() =>
      replaceMediaSlotAsset(this.state(candidate), {
        requirement,
        expectedMediaReviewRevision: dto.expectedMediaReviewRevision,
        asset: ingested.asset,
        provenance: { ...ingested.provenance, actorId: actor.id },
        rights,
        ...(placePhoto ? { visualCheck: chosen.visualCheck ?? null } : {}),
      }),
    );
    // The others stay on offer; the one now attached is no longer a suggestion.
    const mediaPlan = next.mediaPlan.map((entry) =>
      entry.slotKey === slotKey
        ? {
            ...entry,
            suggestions: suggestions.filter(
              (suggestion) => suggestion !== chosen,
            ),
          }
        : entry,
    );
    const altText = mediaIntentOf(candidate.authoring, slotKey)?.altText;
    await this.write(candidate, {
      textRevisionMustMatch: true,
      set: {
        mediaPlan,
        mediaReviewRevision: next.mediaReviewRevision,
        [`draft.${requirement.targetPath}`]: {
          type: requirement.mediaType,
          assets: [
            {
              url: ingested.asset.url,
              ...(altText ? { altText: altText.slice(0, 200) } : {}),
            },
          ],
        },
      },
      event: this.event('media_attached', [slotKey], actor, candidate, {
        mediaReviewRevision: next.mediaReviewRevision,
        details: {
          source: 'suggestion',
          provider: chosen.provider,
          pageUrl: chosen.pageUrl,
          asset: ingested.asset,
          rightsStatus: rights.status,
          superseded: next.previous
            ? {
                assetUrl: next.previous.asset?.url ?? null,
                reviewStatus: next.previous.review?.status ?? null,
                rightsAcknowledged: Boolean(
                  next.previous.rightsAcknowledgement,
                ),
              }
            : null,
        },
      }),
    });
    return this.review.detail(candidateId);
  }

  private soundIsFixed() {
    return new BadRequestException({
      code: 'REVEAL_SOUND_IS_FIXED',
      message: 'جواب هذا السؤال هو طول مقطعه، فما يتبدل بمقطع ثاني.',
    });
  }

  /**
   * «كم طوّلت الصرخة؟» (`reveal-sound.ts`): one recording becomes two files,
   * its beginning for the question and all of it for the reveal. The whole
   * one is stored under its own address, which no player is sent before then.
   */
  private async splitRevealSound(
    whole: Buffer,
    pinned: { durationSeconds: number; revealSeconds?: number },
  ): Promise<{ opening: Buffer; url: string; durationMs: number }> {
    let opening: Buffer;
    let seconds: number;
    try {
      seconds = await this.trimmer!.durationSeconds(whole);
      opening = await this.trimmer!.cutMp3(whole, {
        startSeconds: 0,
        durationSeconds: pinned.durationSeconds,
      });
    } catch (error) {
      throw new UnprocessableEntityException({
        code: 'AUDIO_CUT_FAILED',
        message: error instanceof Error ? error.message : String(error),
      });
    }
    // Half a second is what rounding the answer to a whole second forgives.
    if (Math.abs(seconds - pinned.revealSeconds!) > 0.5) {
      throw new UnprocessableEntityException({
        code: 'REVEAL_SOUND_LENGTH_MISMATCH',
        message: `The sound is ${seconds}s long, not ${pinned.revealSeconds}s`,
      });
    }
    const stored = await this.audio!.ingestBytes(whole);
    if (stored.status !== 'resolved') {
      const body = { code: stored.failureReason, message: stored.detail };
      if (STORAGE_FAILURES.has(stored.failureReason)) {
        throw new ServiceUnavailableException(body);
      }
      throw new UnprocessableEntityException(body);
    }
    return {
      opening,
      url: stored.asset.url,
      durationMs: Math.round(seconds * 1000),
    };
  }

  /** A Bomb question's sound is three seconds at most, however it came. */
  private async assertBombClipLength(clip: Buffer): Promise<void> {
    if (!this.trimmer?.isAvailable()) {
      throw new ServiceUnavailableException({
        code: 'AUDIO_TRIMMER_UNAVAILABLE',
        message: 'The clip cannot be measured on this server',
      });
    }
    const seconds = await this.trimmer.durationSeconds(clip).catch(() => null);
    if (seconds === null) {
      throw new UnprocessableEntityException({
        code: 'AUDIO_UNREADABLE',
        message: 'The clip could not be read',
      });
    }
    if (seconds > BOMB_MAX_CLIP_SECONDS + MP3_PADDING_SECONDS) {
      throw new UnprocessableEntityException({
        code: 'BOMB_CLIP_TOO_LONG',
        message: `مقطع القنبلة ما يزيد عن ${BOMB_MAX_CLIP_SECONDS} ثواني.`,
      });
    }
  }

  /**
   * A YouTube result was chosen. This host is refused the sound itself, so
   * the choice is recorded and the owner's fetch tool brings the recording.
   */
  private async requestFetch(
    candidate: EngineCandidateDocument,
    slotKey: string,
    chosen: CandidateMediaSuggestion,
    dto: CandidateMediaSuggestionDto,
    actor: AuthenticatedUser,
  ) {
    if (dto.durationSeconds !== undefined) {
      if (dto.startSeconds === undefined) {
        throw new BadRequestException({
          code: 'CLIP_START_REQUIRED',
          message: 'اكتب بداية المقطع مع نهايته.',
        });
      }
      // من أول نغمة: a team can win with the longest bid, and hears that long.
      const intent = audioIntentOf(candidate.authoring, slotKey);
      // القنبلة: the same number is the most a clip may last, not the least.
      if (intent?.storedClip && dto.durationSeconds > BOMB_MAX_CLIP_SECONDS) {
        throw new BadRequestException({
          code: 'BOMB_CLIP_TOO_LONG',
          message: `مقطع القنبلة ما يزيد عن ${BOMB_MAX_CLIP_SECONDS} ثواني.`,
        });
      }
      const least = intent?.storedClip ? undefined : intent?.openingClipSeconds;
      if (least && dto.durationSeconds < least) {
        throw new BadRequestException({
          code: 'CLIP_TOO_SHORT',
          message: `مقطع هذا التحدي ما يقل عن ${least} ثانية.`,
        });
      }
    }
    const next = this.transition(() =>
      requestMediaSlotFetch(this.state(candidate), {
        slotKey,
        expectedMediaReviewRevision: dto.expectedMediaReviewRevision,
        pendingFetch: {
          provider: chosen.provider,
          downloadUrl: chosen.downloadUrl,
          title: chosen.title,
          ...(dto.startSeconds !== undefined
            ? { startSeconds: dto.startSeconds }
            : {}),
          ...(dto.durationSeconds !== undefined
            ? { durationSeconds: dto.durationSeconds }
            : {}),
          chosenBy: actor.id,
          chosenAt: new Date().toISOString(),
        },
      }),
    );
    await this.write(candidate, {
      set: {
        mediaPlan: next.mediaPlan,
        mediaReviewRevision: next.mediaReviewRevision,
      },
      event: this.event('media_fetch_requested', [slotKey], actor, candidate, {
        mediaReviewRevision: next.mediaReviewRevision,
        details: {
          provider: chosen.provider,
          pageUrl: chosen.pageUrl,
          startSeconds: dto.startSeconds ?? null,
          durationSeconds: dto.durationSeconds ?? null,
        },
      }),
    });
    return this.review.detail(candidate.candidateId);
  }

  /**
   * Every open candidate slot waiting on the fetch tool, oldest choice first.
   * The tool fetches each recording and sends it to the slot's upload route
   * with `derivedFromUrl` set to `downloadUrl`.
   */
  async pendingFetches() {
    const candidates = await this.candidates
      .find({
        'mediaPlan.pendingFetch.downloadUrl': { $exists: true },
        publishedContentItemId: null,
        reviewStatus: { $nin: ['approved', 'rejected'] },
      })
      .select('candidateId jobId mediaPlan mediaReviewRevision authoring draft')
      .limit(500)
      .lean()
      .exec();
    const pending = candidates.flatMap((candidate) =>
      ((candidate.mediaPlan ?? []) as unknown as CandidateMediaSlot[])
        .filter((slot) => slot.pendingFetch?.downloadUrl)
        .map((slot) => {
          const fetch = slot.pendingFetch!;
          const intent = audioIntentOf(candidate.authoring, slot.slotKey);
          return {
            candidateId: candidate.candidateId,
            jobId: String(candidate.jobId),
            slotKey: slot.slotKey,
            provider: fetch.provider,
            downloadUrl: fetch.downloadUrl,
            videoId: youtubeVideoIdOf(fetch.downloadUrl),
            title: fetch.title,
            song: intent?.subjectAr || intent?.subject || null,
            startSeconds: fetch.startSeconds ?? null,
            // The clip's exact length; null, the server's default.
            durationSeconds: fetch.durationSeconds ?? null,
            chosenAt: fetch.chosenAt,
            expectedMediaReviewRevision: candidate.mediaReviewRevision ?? 0,
          };
        }),
    );
    return pending.sort((a, b) => a.chosenAt.localeCompare(b.chosenAt));
  }

  /**
   * Voice slots whose clips the owner's fetch tool should prepare: open,
   * reviewable candidates, an audio slot with YouTube results and nothing
   * chosen, attached or already prepared. Each lists its first three
   * results. Newest candidates first; the store is read in batches until
   * enough voice slots are found, so a window full of non-voice slots
   * (music, sound effects) cannot hide them.
   */
  async pendingVoicePreparations() {
    const filter = {
      // Narrowed in the store so the batches are not filled by slots that
      // are already chosen, filled or prepared.
      mediaPlan: {
        $elemMatch: {
          'suggestions.provider': YOUTUBE_AUDIO_PROVIDER,
          'asset.url': { $exists: false },
          'pendingFetch.downloadUrl': { $exists: false },
          'preparation.finishedAt': { $exists: false },
        },
      },
      'authoring.audioIntent.youtubeSearch': true,
      status: { $in: [...REVIEWABLE_PIPELINE_STATUSES] },
      publishedContentItemId: null,
      reviewStatus: { $nin: ['approved', 'rejected'] },
    };
    const found: PendingVoicePreparation[] = [];
    let before: unknown = undefined;
    let scanned = 0;
    while (
      found.length < MAX_PENDING_VOICE_PREPARATIONS &&
      scanned < MAX_VOICE_PREPARATION_SCAN
    ) {
      const batch = await this.candidates
        .find(
          before === undefined ? filter : { ...filter, _id: { $lt: before } },
        )
        .select(
          '_id candidateId jobId status mediaPlan mediaReviewRevision authoring reviewStatus publishedContentItemId',
        )
        .sort({ _id: -1 })
        .limit(VOICE_PREPARATION_BATCH)
        .lean()
        .exec();
      scanned += batch.length;
      for (const candidate of batch) {
        found.push(...this.voicePreparationsOf(candidate));
      }
      if (batch.length < VOICE_PREPARATION_BATCH) break;
      before = (batch[batch.length - 1] as { _id?: unknown })._id;
      if (before === undefined) break;
    }
    return found.slice(0, MAX_PENDING_VOICE_PREPARATIONS);
  }

  private voicePreparationsOf(candidate: {
    candidateId: string;
    jobId: unknown;
    status?: string;
    reviewStatus?: string | null;
    publishedContentItemId?: unknown;
    mediaPlan?: unknown;
    authoring?: unknown;
    mediaReviewRevision?: number;
  }): PendingVoicePreparation[] {
    if (
      candidate.publishedContentItemId ||
      ['approved', 'rejected'].includes(candidate.reviewStatus ?? '') ||
      !REVIEWABLE_PIPELINE_STATUSES.includes(candidate.status as never)
    ) {
      return [];
    }
    return (
      (candidate.mediaPlan ?? []) as unknown as CandidateMediaSlot[]
    ).flatMap((slot) => {
      if (
        slot.asset?.url ||
        slot.pendingFetch ||
        slot.preparation?.finishedAt
      ) {
        return [];
      }
      const intent = audioIntentOf(candidate.authoring as never, slot.slotKey);
      if (!intent || !isVoiceClipIntent(intent)) return [];
      const videos = (slot.suggestions ?? [])
        .filter(
          (suggestion) =>
            suggestion.provider === YOUTUBE_AUDIO_PROVIDER &&
            youtubeVideoIdOf(suggestion.downloadUrl),
        )
        .slice(0, PREPARED_VIDEOS_PER_SLOT)
        .map((suggestion) => ({
          videoId: youtubeVideoIdOf(suggestion.downloadUrl)!,
          downloadUrl: suggestion.downloadUrl,
          title: suggestion.title,
          seconds: suggestion.durationSeconds ?? null,
        }));
      if (!videos.length) return [];
      return [
        {
          candidateId: candidate.candidateId,
          jobId: String(candidate.jobId),
          slotKey: slot.slotKey,
          title: intent.subjectAr || intent.subject,
          expectedMediaReviewRevision: candidate.mediaReviewRevision ?? 0,
          videos,
        },
      ];
    });
  }

  /**
   * Stores a voice clip the fetch tool cut, beside the slot rather than in
   * it. The media revision is not moved, so a reviewer with the page open
   * keeps working; a clip that arrives after the reviewer acted is refused.
   */
  async attachPreparedClip(
    candidateId: string,
    slotKey: string,
    dto: PreparedClipUploadDto,
    file: UploadedCandidateMediaFile | undefined,
    actor: AuthenticatedUser,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException({
        code: 'MEDIA_ASSET_REQUIRED',
        message: 'A media file is required',
      });
    }
    const { candidate, requirement } = await this.target(candidateId, slotKey);
    if (requirement.mediaType !== 'audio') {
      throw new BadRequestException({
        code: 'MEDIA_ACQUISITION_NOT_ALLOWED',
        message: `Slot "${slotKey}" does not take prepared clips`,
      });
    }
    this.assertExpectedRevision(candidate, dto.expectedMediaReviewRevision);
    const slot = this.state(candidate).mediaPlan.find(
      (entry) => entry.slotKey === slotKey,
    );
    if (slot?.asset?.url) {
      throw new ConflictException({
        code: 'MEDIA_SLOT_ALREADY_FILLED',
        message: 'This slot already has its sound',
      });
    }
    if (slot?.pendingFetch) {
      throw new ConflictException({
        code: 'MEDIA_FETCH_PENDING',
        message: 'The reviewer already chose a result for this slot',
      });
    }
    const source = (slot?.suggestions ?? []).find(
      (suggestion) =>
        suggestion.provider === YOUTUBE_AUDIO_PROVIDER &&
        suggestion.downloadUrl === dto.derivedFromUrl,
    );
    const videoId = youtubeVideoIdOf(source?.downloadUrl);
    if (!source || !videoId) {
      throw new BadRequestException({
        code: 'MEDIA_DERIVED_SOURCE_UNKNOWN',
        message: 'derivedFromUrl must name a YouTube result this slot offered',
      });
    }
    if (file.mimetype !== 'audio/mpeg') {
      throw new BadRequestException({
        code: 'MEDIA_TYPE_MISMATCH',
        message: 'Prepared clips must be MP3 files',
      });
    }
    if (!this.audio) {
      throw new ServiceUnavailableException({
        code: 'AUDIO_INGESTION_UNAVAILABLE',
        message: 'Audio ingestion is not configured',
      });
    }
    if (this.trimmer?.isAvailable()) {
      let seconds: number;
      try {
        seconds = await this.trimmer.durationSeconds(file.buffer);
      } catch (error) {
        throw new UnprocessableEntityException({
          code: 'AUDIO_UNREADABLE',
          message: error instanceof Error ? error.message : String(error),
        });
      }
      if (seconds > PREPARED_CLIP_MAX_SECONDS) {
        throw new UnprocessableEntityException({
          code: 'PREPARED_CLIP_TOO_LONG',
          message: `A prepared clip is at most ${PREPARED_CLIP_MAX_SECONDS} s`,
        });
      }
    }
    const ingested = await this.audio.ingestBytes(file.buffer);
    if (ingested.status !== 'resolved') {
      const body = { code: ingested.failureReason, message: ingested.detail };
      if (STORAGE_FAILURES.has(ingested.failureReason)) {
        throw new ServiceUnavailableException(body);
      }
      throw new UnprocessableEntityException(body);
    }
    const rights = await this.liveRights(ingested.asset.url, ingested.rights);
    const verdict = await this.voiceVerdict(
      candidate,
      slotKey,
      videoId,
      file.buffer,
      source.title,
    );
    const prepared: CandidatePreparedClip = {
      videoId,
      downloadUrl: source.downloadUrl,
      rank: dto.rank,
      startSeconds: dto.startSeconds,
      seconds: dto.seconds,
      ...(dto.transcript ? { transcript: dto.transcript } : {}),
      ...verdict,
      audioUrl: ingested.asset.url,
      asset: ingested.asset,
      provenance: {
        ...ingested.provenance,
        acquisition: 'retrieve',
        provider: YOUTUBE_AUDIO_PROVIDER,
        sourceUrl: source.downloadUrl,
        derivedFromUrl: source.downloadUrl,
        licenceNote: `${YOUTUBE_LICENCE_NOTE} · ${source.title} · prepared from ${dto.startSeconds}s, ${dto.seconds}s`,
        actorId: actor.id,
      },
      rights,
      preparedAt: new Date().toISOString(),
    };
    const state = this.state(candidate);
    await this.write(candidate, {
      set: {
        mediaPlan: state.mediaPlan.map((entry) =>
          entry.slotKey === slotKey
            ? {
                ...entry,
                preparedClips: withPreparedClip(entry.preparedClips, prepared),
              }
            : entry,
        ),
      },
      event: this.event('media_clip_prepared', [slotKey], actor, candidate, {
        mediaReviewRevision: state.mediaReviewRevision,
        details: {
          videoId,
          rank: dto.rank,
          startSeconds: dto.startSeconds,
          seconds: dto.seconds,
          asset: ingested.asset,
          storage: ingested.storage,
        },
      }),
    });
    return this.review.detail(candidateId);
  }

  /** One optional Gemini check; any failure leaves the clip unchecked. */
  private async voiceVerdict(
    candidate: { candidateId: string; jobId: unknown; authoring?: unknown },
    slotKey: string,
    videoId: string,
    audioBytes: Buffer,
    sourceTitle: string,
  ): Promise<{ voiceOk?: boolean; checkNote?: string }> {
    if (!this.audioCheck?.isVoiceClipCheckEnabled()) return {};
    try {
      const intent = (
        candidate.authoring as
          | { audioIntent?: { subject?: string; subjectAr?: string } }
          | undefined
      )?.audioIntent;
      const result = await this.audioCheck.checkVoiceClip({
        jobId: String(candidate.jobId),
        reservationKey: `${candidate.candidateId}:${slotKey}:prep:${videoId}`,
        audioBytes,
        characterOrSource: intent?.subject ?? intent?.subjectAr ?? sourceTitle,
        clipTitle: sourceTitle,
      });
      if (result.status !== 'checked' || typeof result.voiceOk !== 'boolean') {
        return {};
      }
      return {
        voiceOk: result.voiceOk,
        ...(result.note ? { checkNote: result.note.slice(0, 160) } : {}),
      };
    } catch {
      return {};
    }
  }

  /**
   * The fetch tool is done with a slot, with or without clips: it is not
   * listed again, and the review screen stops waiting for it.
   */
  async finishVoicePreparation(
    candidateId: string,
    slotKey: string,
    dto: Pick<PreparedClipsDoneDto, 'expectedMediaReviewRevision' | 'notes'>,
    actor: AuthenticatedUser,
  ) {
    const { candidate } = await this.target(candidateId, slotKey);
    this.assertExpectedRevision(candidate, dto.expectedMediaReviewRevision);
    const state = this.state(candidate);
    const preparation = {
      finishedAt: new Date().toISOString(),
      notes: (dto.notes ?? []).map(({ videoId, note }) => ({ videoId, note })),
    };
    await this.write(candidate, {
      set: {
        mediaPlan: state.mediaPlan.map((entry) =>
          entry.slotKey === slotKey ? { ...entry, preparation } : entry,
        ),
      },
      event: this.event(
        'media_preparation_finished',
        [slotKey],
        actor,
        candidate,
        {
          mediaReviewRevision: state.mediaReviewRevision,
          details: {
            clips: (
              state.mediaPlan.find((entry) => entry.slotKey === slotKey)
                ?.preparedClips ?? []
            ).length,
            notes: preparation.notes,
          },
        },
      ),
    });
    return this.review.detail(candidateId);
  }

  /**
   * The reviewer heard a prepared clip and took it: its stored file becomes
   * the slot's sound, approved, as a clip chosen with a start second is.
   */
  async choosePreparedClip(
    candidateId: string,
    slotKey: string,
    dto: Pick<
      PreparedClipChooseDto,
      'expectedMediaReviewRevision' | 'audioUrl'
    >,
    actor: AuthenticatedUser,
  ) {
    const { candidate, requirement } = await this.target(candidateId, slotKey);
    if (requirement.mediaType !== 'audio') {
      throw new BadRequestException({
        code: 'MEDIA_ACQUISITION_NOT_ALLOWED',
        message: `Slot "${slotKey}" does not take prepared clips`,
      });
    }
    this.assertExpectedRevision(candidate, dto.expectedMediaReviewRevision);
    const slot = this.state(candidate).mediaPlan.find(
      (entry) => entry.slotKey === slotKey,
    );
    const chosen = (slot?.preparedClips ?? []).find(
      (entry) => entry.audioUrl === dto.audioUrl,
    );
    if (!chosen?.asset?.url) {
      throw new BadRequestException({
        code: 'PREPARED_CLIP_UNKNOWN',
        message: 'That sound is not one of the prepared clips on this slot',
      });
    }
    const rights = await this.liveRights(chosen.asset.url, chosen.rights);
    const next = this.transition(() =>
      replaceMediaSlotAsset(this.state(candidate), {
        requirement,
        expectedMediaReviewRevision: dto.expectedMediaReviewRevision,
        asset: chosen.asset,
        provenance: {
          ...chosen.provenance,
          actorId: actor.id,
          licenceNote: `${YOUTUBE_LICENCE_NOTE} · prepared from ${chosen.startSeconds}s, ${chosen.seconds}s`,
        },
        rights,
      }),
    );
    // The results and the other clips stay on offer, so the reviewer can
    // still change their mind without a new search or a new preparation.
    const kept = {
      mediaPlan: next.mediaPlan.map((entry) =>
        entry.slotKey === slotKey
          ? {
              ...entry,
              suggestions: next.previous?.suggestions ?? null,
              preparedClips: next.previous?.preparedClips ?? null,
              preparation: next.previous?.preparation ?? null,
            }
          : entry,
      ),
      mediaReviewRevision: next.mediaReviewRevision,
    };
    const approved = this.transition(() =>
      recordMediaReview(kept, {
        slotKey,
        expectedMediaReviewRevision: kept.mediaReviewRevision,
        status: 'approved',
        explanation: `Prepared clip from ${chosen.startSeconds}s, chosen in voice review`,
        actorId: actor.id,
        actorEmail: actor.email,
        at: new Date(),
      }),
    );
    await this.write(candidate, {
      textRevisionMustMatch: true,
      set: {
        mediaPlan: approved.mediaPlan,
        mediaReviewRevision: approved.mediaReviewRevision,
        [`draft.${requirement.targetPath}`]: {
          type: requirement.mediaType,
          assets: [{ url: chosen.asset.url }],
        },
      },
      event: this.event('media_attached', [slotKey], actor, candidate, {
        mediaReviewRevision: approved.mediaReviewRevision,
        details: {
          source: 'prepared-clip',
          videoId: chosen.videoId,
          startSeconds: chosen.startSeconds,
          seconds: chosen.seconds,
          asset: chosen.asset,
          rightsStatus: rights.status,
          superseded: next.previous?.asset?.url
            ? {
                assetUrl: next.previous.asset.url,
                reviewStatus: next.previous.review?.status ?? null,
                rightsAcknowledged: Boolean(
                  next.previous.rightsAcknowledgement,
                ),
              }
            : null,
        },
      }),
    });
    return this.review.detail(candidateId);
  }

  private async cutFetchedRecording(
    candidate: EngineCandidateDocument,
    slotKey: string,
    sourceUrl: string,
    bytes: Buffer,
    sectionStartSeconds: number,
    actor: AuthenticatedUser,
  ): Promise<{
    clip: Buffer;
    title: string;
    startSeconds: number;
    seconds: number;
    reviewerChoseStart: boolean;
    /** Who chose this recording; only read when `reviewerChoseStart`. */
    chosenBy: string;
  }> {
    if (!this.trimmer?.isAvailable()) {
      throw new ServiceUnavailableException({
        code: 'AUDIO_TRIMMER_UNAVAILABLE',
        message: 'The audio cutter is not available on this server',
      });
    }
    const slot = this.state(candidate).mediaPlan.find(
      (entry) => entry.slotKey === slotKey,
    );
    const chosen = (slot?.suggestions ?? []).find(
      (suggestion) => suggestion.downloadUrl === sourceUrl,
    );
    const intent = audioIntentOf(candidate.authoring, slotKey);
    const [songTitle, ...artist] = (
      intent?.subjectAr ||
      intent?.subject ||
      chosen?.title ||
      ''
    ).split(/\s+[-–—]\s+/);
    // The start the reviewer gave with this very recording, if any.
    const chosenStart =
      slot?.pendingFetch?.downloadUrl === sourceUrl
        ? slot.pendingFetch.startSeconds
        : undefined;
    // A window of the recording only makes sense around a start inside it.
    if (
      sectionStartSeconds > 0 &&
      (chosenStart === undefined || chosenStart < sectionStartSeconds)
    ) {
      throw new BadRequestException({
        code: 'MEDIA_SECTION_MISMATCH',
        message: 'The file sent does not hold the chosen start',
      });
    }
    const startSeconds =
      chosenStart === undefined
        ? undefined
        : hundredth(chosenStart - sectionStartSeconds);
    const engineListened =
      chosenStart !== undefined &&
      slot?.pendingFetch?.chosenBy === ENGINE_LISTEN;
    // A pinned «تقليد الصوت» clip (voice-mimic-clips.data.ts), a clip whose
    // end the reviewer set, and one the model heard carry their own length:
    // the window is cut exactly as it is.
    const exactSeconds =
      slot?.pendingFetch?.downloadUrl === sourceUrl &&
      startSeconds !== undefined
        ? slot.pendingFetch.durationSeconds
        : undefined;
    let cut: Awaited<ReturnType<typeof cutSongOpening>> | null = null;
    try {
      // The recording is used as it came: re-encoding minutes of sound to
      // cut fifteen seconds timed out on this host (staging, 2026-12-11).
      const sourceSeconds = await this.trimmer.durationSeconds(bytes);
      if (exactSeconds !== undefined) {
        // Nothing is moved: a window that does not fit inside the recording
        // is the wrong recording. Its last moment may be missing, since
        // YouTube rounds a length up.
        if (
          startSeconds! + exactSeconds <=
          sourceSeconds + RECORDING_END_SLACK_SECONDS
        ) {
          cut = await this.cutExactWindow({
            bytes,
            startSeconds: startSeconds!,
            seconds: hundredth(
              Math.min(exactSeconds, sourceSeconds - startSeconds!),
            ),
            // A person's window is their decision; the model's is heard again.
            avoidSungTitles: engineListened
              ? intent?.avoidSungTitles
              : undefined,
            clipTitle: chosen?.title ?? songTitle,
            songTitle,
            artist: artist.join(' - '),
            jobId: String(candidate.jobId),
            reservationKey: `${candidate.candidateId}:${slotKey}:heard:${youtubeVideoIdOf(sourceUrl)}:${chosenStart}`,
          });
        }
      } else if (
        // A window that ends before the chosen start: the video is shorter.
        // Cutting would quietly hand back an earlier part instead.
        !(sectionStartSeconds > 0 && startSeconds! >= sourceSeconds)
      ) {
        cut = await cutSongOpening(
          { trimmer: this.trimmer, audioCheck: this.audioCheck },
          {
            source: bytes,
            sourceSeconds,
            seconds:
              intent?.openingClipSeconds ??
              (intent?.youtubeSearch
                ? GAME_SOUND_CLIP_SECONDS
                : FETCHED_CLIP_SECONDS),
            clipTitle: chosen?.title ?? songTitle,
            songTitle,
            artist: artist.join(' - '),
            avoidSungTitles: intent?.avoidSungTitles,
            // A game sound has no singer to find: without the reviewer's
            // second it starts where the recording starts.
            startSeconds:
              startSeconds ?? (intent?.youtubeSearch ? 0 : undefined),
            jobId: String(candidate.jobId),
            reservationScope: `${candidate.candidateId}:${slotKey}`,
            sourceKey: sourceUrl,
          },
        );
      }
    } catch (error) {
      throw new UnprocessableEntityException({
        code: 'AUDIO_CUT_FAILED',
        message: error instanceof Error ? error.message : String(error),
      });
    }
    if (!cut) {
      await this.recordFetchFailure(
        candidate,
        slotKey,
        'START_BEYOND_RECORDING',
        actor,
      );
      throw new UnprocessableEntityException({
        code: 'START_BEYOND_RECORDING',
        message: 'The start second is past the end of this recording',
      });
    }
    if (cut.status !== 'cut') {
      // The slot stops waiting and says why, so the fetch tool does not send
      // the same recording again and the reviewer sees what to do.
      await this.recordFetchFailure(
        candidate,
        slotKey,
        cut.failureReason,
        actor,
      );
      throw new UnprocessableEntityException({
        code: cut.failureReason,
        message:
          'No usable clip was found in this recording; choose it again with a start second',
      });
    }
    return {
      clip: cut.clip,
      title: chosen?.title ?? songTitle,
      startSeconds: hundredth(cut.startSeconds + sectionStartSeconds),
      seconds: Math.round(cut.seconds * 10) / 10,
      reviewerChoseStart: chosenStart !== undefined && !engineListened,
      chosenBy: slot?.pendingFetch?.chosenBy ?? actor.id,
    };
  }

  /** A window whose start and length are already decided, cut as it is. */
  private async cutExactWindow(input: {
    bytes: Buffer;
    startSeconds: number;
    seconds: number;
    avoidSungTitles?: readonly string[];
    clipTitle: string;
    songTitle: string;
    artist: string;
    jobId: string;
    reservationKey: string;
  }): Promise<Awaited<ReturnType<typeof cutSongOpening>>> {
    const { startSeconds, seconds } = input;
    let clip: Buffer;
    try {
      clip = await this.trimmer!.cutMp3(input.bytes, {
        startSeconds,
        durationSeconds: seconds,
      });
    } catch (error) {
      if (error instanceof SilentClipError) {
        return { status: 'failed', failureReason: 'SONG_CLIP_SILENT' };
      }
      throw error;
    }
    if (input.avoidSungTitles?.length) {
      const heard = this.audioCheck?.isAvailable()
        ? await this.audioCheck.locateTitleFreeWindow({
            jobId: input.jobId,
            reservationKey: input.reservationKey,
            audioBytes: clip,
            mimetype: 'audio/mpeg',
            clipTitle: input.clipTitle,
            songTitle: input.songTitle,
            artist: input.artist,
            previewSeconds: seconds,
            titles: [...input.avoidSungTitles],
            windowSeconds: seconds,
          })
        : null;
      if (heard?.status !== 'located') {
        return {
          status: 'failed',
          failureReason:
            heard?.status === 'title-in-clip'
              ? 'SONG_TITLE_IN_CLIP'
              : heard?.status === 'silent'
                ? 'SONG_NO_VOCALS'
                : 'VOCALS_NOT_LOCATED',
        };
      }
    }
    return { status: 'cut', clip, startSeconds, seconds };
  }

  /**
   * The fetch tool could not bring the chosen clip. Only the choice it tried
   * is cancelled: a newer one has moved the revision on.
   */
  async reportFetchFailure(
    candidateId: string,
    slotKey: string,
    dto: CandidateMediaFetchFailureDto,
    actor: AuthenticatedUser,
  ) {
    const { candidate } = await this.target(candidateId, slotKey);
    this.assertExpectedRevision(candidate, dto.expectedMediaReviewRevision);
    const slot = this.state(candidate).mediaPlan.find(
      (entry) => entry.slotKey === slotKey,
    );
    if (slot?.pendingFetch?.downloadUrl !== dto.downloadUrl) {
      throw new ConflictException({
        code: 'MEDIA_FETCH_NOT_PENDING',
        message: 'This slot is not waiting for that recording',
      });
    }
    await this.recordFetchFailure(
      candidate,
      slotKey,
      dto.reason,
      actor,
      dto.detail,
    );
    return this.review.detail(candidateId);
  }

  private async recordFetchFailure(
    candidate: EngineCandidateDocument,
    slotKey: string,
    failureReason: string,
    actor: AuthenticatedUser,
    failureDetail: string | null = null,
  ): Promise<void> {
    const state = this.state(candidate);
    const mediaReviewRevision = state.mediaReviewRevision + 1;
    await this.write(candidate, {
      set: {
        mediaPlan: state.mediaPlan.map((entry) =>
          entry.slotKey === slotKey
            ? { ...entry, pendingFetch: null, failureReason, failureDetail }
            : entry,
        ),
        mediaReviewRevision,
      },
      event: this.event('media_fetch_failed', [slotKey], actor, candidate, {
        mediaReviewRevision,
        details: { failureReason, failureDetail },
      }),
    });
  }

  async recordReview(
    candidateId: string,
    slotKey: string,
    dto: CandidateMediaReviewDto,
    actor: AuthenticatedUser,
  ) {
    const { candidate } = await this.target(candidateId, slotKey);
    this.assertExpectedRevision(candidate, dto.expectedMediaReviewRevision);
    const next = this.transition(() =>
      recordMediaReview(this.state(candidate), {
        slotKey,
        expectedMediaReviewRevision: dto.expectedMediaReviewRevision,
        status: dto.status,
        reasonCode: dto.reasonCode ?? null,
        explanation: dto.explanation ?? null,
        actorId: actor.id,
        actorEmail: actor.email,
        at: new Date(),
      }),
    );
    const decided = next.mediaPlan.find((slot) => slot.slotKey === slotKey);
    await this.write(candidate, {
      set: {
        mediaPlan: next.mediaPlan,
        mediaReviewRevision: next.mediaReviewRevision,
      },
      event: this.event('media_reviewed', [slotKey], actor, candidate, {
        mediaReviewRevision: next.mediaReviewRevision,
        details: {
          status: dto.status,
          assetUrl: decided?.review?.assetUrl ?? null,
          reasonCode: dto.reasonCode ?? null,
          explanation: dto.explanation ?? null,
        },
      }),
    });
    return this.review.detail(candidateId);
  }

  async acknowledgeRights(
    candidateId: string,
    slotKey: string,
    dto: CandidateMediaRightsAcknowledgementDto,
    actor: AuthenticatedUser,
  ) {
    // Rights can change after text approval (a record turns PENDING or
    // EXPIRED). Acknowledging is the one media action still allowed then: it
    // records a decision about the approved asset as-is and touches no draft
    // field, so the approval, its content hash and the text assessment hold.
    const { candidate } = await this.target(candidateId, slotKey, {
      rightsOnly: true,
    });
    const afterApproval = candidate.reviewStatus === 'approved';
    this.assertExpectedRevision(candidate, dto.expectedMediaReviewRevision);
    // The acknowledgment binds to the rights status as it is *now*, read from
    // the authoritative record, not to a snapshot taken at attachment.
    const state = await this.stateWithLiveRights(candidate);
    const next = this.transition(() =>
      acknowledgeMediaRights(state, {
        slotKey,
        expectedMediaReviewRevision: dto.expectedMediaReviewRevision,
        note: dto.note,
        actorId: actor.id,
        actorEmail: actor.email,
        at: new Date(),
      }),
    );
    const acknowledged = next.mediaPlan.find(
      (slot) => slot.slotKey === slotKey,
    )?.rightsAcknowledgement;
    await this.write(candidate, {
      set: {
        mediaPlan: next.mediaPlan,
        mediaReviewRevision: next.mediaReviewRevision,
      },
      allowApproved: afterApproval,
      event: this.event(
        'media_rights_acknowledged',
        [slotKey],
        actor,
        candidate,
        {
          mediaReviewRevision: next.mediaReviewRevision,
          details: {
            assetUrl: acknowledged?.assetUrl ?? null,
            rightsStatus: acknowledged?.rightsStatus ?? null,
            note: acknowledged?.note ?? null,
            afterApproval,
          },
        },
      ),
    });
    return this.review.detail(candidateId);
  }

  /**
   * Loads the candidate and resolves the slot against the registry for the
   * candidate's job target, refusing anything outside the contract and any
   * candidate whose text decision has closed media editing.
   */
  private async target(
    candidateId: string,
    slotKey: string,
    options: { rightsOnly?: boolean } = {},
  ): Promise<{
    candidate: EngineCandidateDocument;
    requirement: MediaSlotRequirement;
  }> {
    if (!SLOT_KEY.test(slotKey ?? '')) {
      throw new BadRequestException({
        code: 'MEDIA_SLOT_INVALID',
        message: 'Slot key is malformed',
      });
    }
    const candidate = await this.candidates
      .findOne({ candidateId })
      .lean()
      .exec();
    if (!candidate) {
      throw new NotFoundException('Content Engine candidate not found');
    }
    const job = await this.jobs.findById(candidate.jobId).lean().exec();
    if (!job) {
      throw new ConflictException({
        code: 'CANDIDATE_JOB_MISSING',
        message: 'Candidate job is missing; media cannot be resolved',
      });
    }
    const requirement = resolveMediaRequirements({
      mechanicKey: job.mechanicKey,
      scopeKey: job.scopeKey,
      // Without this the reviewer's own upload is refused as
      // MEDIA_SLOT_NOT_REGISTERED on the very slot the gate demands.
      familyModality: familyModalityOf(
        candidate.authoring,
        this.review.modalityLookup(
          job as { worldKey?: string | null; scopeKey?: string | null },
        ),
      ),
      imageAcquisition: familyImageAcquisitionOf(candidate.authoring),
    }).find((slot) => slot.slotKey === slotKey);
    if (!requirement) {
      throw new BadRequestException({
        code: 'MEDIA_SLOT_NOT_REGISTERED',
        message: `Slot "${slotKey}" is not part of the media contract for ${job.mechanicKey}/${job.scopeKey}`,
      });
    }
    if (candidate.publishedContentItemId) {
      throw new ConflictException({
        code: 'MEDIA_LOCKED',
        message: 'Candidate already created a canonical draft',
      });
    }
    if (candidate.reviewStatus === 'approved' && !options.rightsOnly) {
      throw new ConflictException({
        code: 'MEDIA_LOCKED',
        message:
          'Media is fixed once the candidate is approved; edit the candidate to void the approval before changing media',
      });
    }
    if (candidate.reviewStatus === 'rejected') {
      throw new ConflictException({
        code: 'MEDIA_LOCKED',
        message: 'Rejected candidates do not take media changes',
      });
    }
    return { candidate, requirement };
  }

  private assertExpectedRevision(
    candidate: EngineCandidateDocument,
    expected: number,
  ) {
    if ((candidate.mediaReviewRevision ?? 0) !== expected) {
      throw new ConflictException({
        code: 'MEDIA_REVISION_CONFLICT',
        message: 'Candidate media changed; reload before acting',
        currentMediaReviewRevision: candidate.mediaReviewRevision ?? 0,
      });
    }
  }

  private state(candidate: EngineCandidateDocument) {
    return {
      mediaPlan: (candidate.mediaPlan ?? []) as unknown as CandidateMediaSlot[],
      mediaReviewRevision: candidate.mediaReviewRevision ?? 0,
    };
  }

  private async stateWithLiveRights(candidate: EngineCandidateDocument) {
    const state = this.state(candidate);
    if (!this.mediaRights) return state;
    const urls = state.mediaPlan
      .map((slot) => slot.asset?.url?.trim())
      .filter((url): url is string => Boolean(url));
    if (!urls.length) return state;
    const now = new Date();
    const statuses = await this.mediaRights.statusForMany(urls, now);
    return {
      ...state,
      mediaPlan: withLiveRights(
        state.mediaPlan,
        // Only an existing record overrides the stored observation.
        new Map(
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
        ),
        now,
      ),
    };
  }

  private async liveRights(
    url: string,
    fallback: CandidateMediaRights,
  ): Promise<CandidateMediaRights> {
    if (!this.mediaRights) return fallback;
    const now = new Date();
    const status = await this.mediaRights.statusFor(url, now);
    // No record means nothing is known; keep the ingestion's own observation.
    if (!status.recordExists) return fallback;
    return {
      status: status.assetRights,
      source: 'media-rights',
      licence: status.licence,
      rightsHolder: status.rightsHolder,
      observedAt: now.toISOString(),
    };
  }

  private transition<T>(run: () => T): T {
    try {
      return run();
    } catch (error) {
      if (!(error instanceof CandidateMediaTransitionError)) throw error;
      const body = { code: error.code, message: error.message };
      if (error.code === 'MEDIA_REVISION_CONFLICT') {
        throw new ConflictException(body);
      }
      if (error.code === 'MEDIA_RIGHTS_BLOCKED') {
        throw new ConflictException(body);
      }
      throw new BadRequestException(body);
    }
  }

  private event(
    action: CandidateMediaEvent['action'],
    slotKeys: string[],
    actor: AuthenticatedUser,
    candidate: EngineCandidateDocument,
    input: { mediaReviewRevision: number; details: Record<string, unknown> },
  ): CandidateMediaEvent {
    return {
      action,
      slotKeys,
      actorId: actor.id,
      actorEmail: actor.email,
      occurredAt: new Date(),
      mediaReviewRevision: input.mediaReviewRevision,
      reviewRevision: candidate.reviewRevision ?? 0,
      details: input.details,
    };
  }

  /**
   * One conditional write. It matches only if the media revision is still
   * the one the action was computed from and the candidate is still open; an
   * attach also requires the text revision to be unchanged, because it writes
   * into the draft that a text edit replaces whole.
   */
  private async write(
    candidate: EngineCandidateDocument,
    input: {
      set: Record<string, unknown>;
      event: CandidateMediaEvent;
      textRevisionMustMatch?: boolean;
      /**
       * Rights acknowledgment on an approved, unpublished candidate. It must
       * still be approved at the same text revision when the write lands, so
       * an edit that voided the approval in between turns this into a 409.
       */
      allowApproved?: boolean;
    },
  ): Promise<void> {
    const revision = candidate.mediaReviewRevision ?? 0;
    const result = await this.candidates
      .updateOne(
        {
          candidateId: candidate.candidateId,
          publishedContentItemId: null,
          ...(input.allowApproved
            ? {
                reviewStatus: 'approved',
                reviewRevision: candidate.reviewRevision ?? 0,
              }
            : { reviewStatus: { $nin: ['approved', 'rejected'] } }),
          mediaReviewRevision: revision === 0 ? { $in: [0, null] } : revision,
          ...(input.textRevisionMustMatch
            ? { reviewRevision: candidate.reviewRevision ?? 0 }
            : {}),
        },
        { $set: input.set, $push: { mediaEvents: input.event } },
      )
      .exec();
    if (result.matchedCount !== 1) {
      throw new ConflictException({
        code: 'MEDIA_REVISION_CONFLICT',
        message:
          'Candidate changed while the media action ran; reload and retry',
      });
    }
  }
}
