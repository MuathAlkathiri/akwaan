import type { SongSoundIntent } from '../domain/song-sound';
import { runPool } from '../domain/run-pool';
import { StepClock } from '../domain/step-clock';
import {
  SONG_SOUND_PROVIDER,
  SongSoundClipService,
} from './song-sound-clip.service';
import { createHash } from 'node:crypto';
import { Injectable, Logger, Optional } from '@nestjs/common';
import {
  audioIntentOf,
  gameSoundYoutubeQuery,
  isVoiceClipIntent,
  CandidateMediaIntent,
  CandidatePinnedAudioClip,
  CandidateStoredClip,
  mediaIntentOf,
} from '../domain/candidate-media-intent';
import {
  CandidateMediaPendingFetch,
  CandidateMediaSlot,
  CandidateMediaSuggestion,
  ENGINE_LISTEN,
  MEDIA_AWAITING_LOCAL_FETCH,
  MediaVisualCheck,
  replaceMediaSlotAsset,
} from '../domain/candidate-media-plan';
import {
  markPhrasesWithoutText,
  DiscoveredMedia,
  licenceNoteOf,
  noteStatesUsableLicence,
  plainSubjectPhrases,
  statesUsableLicence,
  subjectTokens,
  titleNamesSubject,
} from '../domain/media-discovery';
import { familyModalityOf } from './content-engine-review.service';
import {
  familyImageAcquisitionOf,
  resolveMediaRequirements,
} from '../domain/media-requirements';
import { EngineImageIngestionService } from '../infrastructure/engine-image-ingestion.service';
import {
  EngineAudioIngestionService,
  isMp3Bytes,
  isPcmWavBytes,
} from '../infrastructure/engine-audio-ingestion.service';
import {
  FANDOM_WIKI_PROVIDER,
  FandomWikiDiscoveryProvider,
} from '../infrastructure/fandom-wiki.discovery';
import {
  MYINSTANTS_AUDIO_PROVIDER,
  MYINSTANTS_MAX_AUDITION_BYTES,
  MyInstantsAudioDiscoveryProvider,
} from '../infrastructure/myinstants-audio.discovery';
import { MediaDiscoveryService } from './media-discovery.service';
import { pictureContextOf, verdictStillHolds } from '../domain/library-growth';
import {
  MEDIA_LIBRARY_PROVIDER,
  MediaLibraryService,
} from './media-library.service';
import { MediaVisualCheckService } from './media-visual-check.service';
import { MediaAudioCheckService } from './media-audio-check.service';
import {
  ITUNES_PREVIEW_LICENCE_NOTE,
  ITUNES_SONG_PREVIEW_PROVIDER,
  ItunesSongPreviewDiscoveryProvider,
} from '../infrastructure/itunes-song-preview.discovery';
import { BOMB_MAX_CLIP_SECONDS } from '../../world-content/domain/bomb-content.policy';
import {
  AudioTrimmerService,
  SilentClipError,
} from '../infrastructure/audio-trimmer.service';
import {
  clearYoutubeLead,
  rankVoiceVideos,
  rankYoutubeVideos,
  YOUTUBE_AUDIO_PROVIDER,
  YOUTUBE_LICENCE_NOTE,
  YoutubeSongSearchProvider,
  youtubeWatchUrl,
} from '../infrastructure/youtube-song-search.provider';
import {
  cutSongOpening,
  TRIMMED_MP3_BITS_PER_SECOND,
} from './song-opening-cutter';
import {
  GEMINI_IMAGE_CLEAN_PROVIDER,
  GeminiImageTextCleanerProvider,
} from '../infrastructure/gemini-image-text-cleaner.provider';
import { EngineBudgetService } from './engine-budget.service';
import {
  listenBriefOf,
  type YoutubeListenResult,
  YoutubeListenService,
} from './youtube-listen.service';

/** One image attached and up to three more to choose from. */
export const ENRICHMENT_DISCOVERY_LIMIT = 4;
/** Wiki clips offered to an audio slot for the reviewer to listen to. */
const AUDIO_SUGGESTION_LIMIT = 6;
/** Max MyInstants clips fetched & auditioned with Gemini Audio per candidate. */
const AUDIO_AUDITION_FETCH_LIMIT = 8;
const AUDIO_AUDITION_MAX_CHECKS = 5;
/** Larger than a soundboard MP3: a wiki's PCM WAV voice line runs ~300 KB. */
const AUDIO_AUDITION_MAX_BYTES = 2 * 1024 * 1024;
/** Anything smaller is a stub or an error page, not a clip worth a call. */
const AUDIO_AUDITION_MIN_BYTES = 4_000;
/** Store previews heard per song slot: each is one Gemini call. */
const SONG_PREVIEW_MAX_CHECKS = 3;
/** YouTube results offered when the store has no usable recording. */
const YOUTUBE_SUGGESTION_LIMIT = 5;
/** A game sound may be a short upload of one line; shorter is not a clip. */
const GAME_SOUND_MIN_VIDEO_SECONDS = 3;
/** A song title folded for loose comparison across store and authored forms. */
function songTitleKey(title: string | undefined): string {
  return (title ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\([^)]*\)|\[[^\]]*\]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .replace(/^ال/, '');
}

/** One clip a source found, with how the server downloads it to listen. */
interface AudioClipCandidate {
  suggestion: CandidateMediaSuggestion;
  fetchBytes: () => Promise<Buffer>;
}

/**
 * The format Gemini is told it hears, from the bytes, never from a file name
 * or a server's header (Fandom answers a refused request with a JPEG). Null
 * when the bytes are no audio the check accepts.
 */
export function auditionMimeOf(
  bytes: Buffer,
): 'audio/mpeg' | 'audio/wav' | 'audio/ogg' | null {
  if (isMp3Bytes(bytes)) return 'audio/mpeg';
  if (isPcmWavBytes(bytes)) return 'audio/wav';
  if (bytes.length >= 4 && bytes.subarray(0, 4).toString('ascii') === 'OggS')
    return 'audio/ogg';
  return null;
}
/** Web results offered when nothing trustworthy was found. One paid request. */
const WEB_SUGGESTION_LIMIT = 6;
/** Between download attempts, so a batch is never a burst at one host. */
const DEFAULT_PAUSE_MS = 1_000;

/** Pictures of one question looked at together. */
export const LOOKS_TOGETHER = 4;
/** Provenance name for a picture the owner pinned to a record. */
export const PINNED_MEDIA_PROVIDER = 'owner-pinned';
/** Who chose a clip the engine picked itself because it clearly led. */
export const ENGINE_CLEAR_LEAD = 'engine:clear-lead';

const withSuggestions = (
  plan: CandidateMediaSlot[],
  slotKey: string,
  suggestions: CandidateMediaSuggestion[],
): CandidateMediaSlot[] =>
  suggestions.length
    ? plan.map((slot) =>
        slot.slotKey === slotKey ? { ...slot, suggestions } : slot,
      )
    : plan;

/**
 * A real-photo family (`photographOnly`) looks at more of what the catalogues
 * hold before the web is asked: the same vision check, a few more looks.
 */
export const PHOTO_DISCOVERY_LIMIT = 6;
/** Shorter side, in pixels, below which a real-photo picture is too small for a TV. */
export const PHOTO_MIN_SHORT_SIDE = 800;
/**
 * Commons and Wikidata hand back a 1280 px wide rendition of a larger file
 * (the width is ours: wikimedia-commons.discovery.ts), so a 16:9 photograph
 * arrives 720 px tall. That limit is the rendition's, not the photograph's.
 */
export const PHOTO_RENDITION_MIN_SHORT_SIDE = 720;
/** Asked of discovery; each result is then held to `photoLargeEnough`. */
export const PHOTO_DISCOVERY_MIN_SHORT_SIDE = PHOTO_RENDITION_MIN_SHORT_SIDE;
const WIKIMEDIA_PROVIDERS = new Set(['wikimedia-commons', 'wikidata']);

/** Whether a picture is big enough to show on a TV in a real-photo family. */
export function photoLargeEnough(
  provider: string,
  width: number,
  height: number,
): boolean {
  const short = Math.min(width, height);
  const long = Math.max(width, height);
  if (WIKIMEDIA_PROVIDERS.has(provider) && long >= 1280)
    return short >= PHOTO_RENDITION_MIN_SHORT_SIDE;
  return short >= PHOTO_MIN_SHORT_SIDE;
}

/**
 * Stock libraries, print shops and stores: what they show is a product or an
 * agency's frame, and a real-photo family tries them only after every other
 * web result.
 */
const STOCK_OR_SHOP_HOSTS =
  /(?:^|\.)(?:unsplash\.com|pexels\.com|pixabay\.com|shutterstock\.com|istockphoto\.com|gettyimages\.[a-z.]+|alamy\.com|dreamstime\.com|depositphotos\.com|123rf\.com|stock\.adobe\.com|vecteezy\.com|freepik\.com|bbcearth\.com|greatbigcanvas\.com|fineartamerica\.com|redbubble\.com|etsy\.com|amazon\.[a-z.]+|ebay\.[a-z.]+|chewy\.com|walmart\.com|pinterest\.[a-z.]+|pinimg\.com)$/i;

function isStockOrShop(media: DiscoveredMedia): boolean {
  for (const url of [media.pageUrl, media.downloadUrl]) {
    try {
      if (STOCK_OR_SHOP_HOSTS.test(new URL(url).hostname)) return true;
    } catch {
      // An unreadable address says nothing about the host.
    }
  }
  return false;
}

/** Web results with stock and shop pages moved last, order otherwise kept. */
export function rankPhotoSources(
  found: readonly DiscoveredMedia[],
): DiscoveredMedia[] {
  return [
    ...found.filter((media) => !isStockOrShop(media)),
    ...found.filter(isStockOrShop),
  ];
}

export interface MediaEnrichmentInput {
  mechanicKey: string;
  scopeKey: string;
  authoring: unknown;
  mediaPlan: readonly CandidateMediaSlot[];
  mediaReviewRevision?: number | null;
  /**
   * Files other questions of the same batch already hold (their source
   * addresses): never attached a second time (animals prod-1: one peacock
   * head on two questions).
   */
  excludeSourceUrls?: readonly string[];
  /**
   * Takes these addresses for this question before its file is fetched, or
   * says another question of the batch has them. Questions look for pictures
   * together, so `excludeSourceUrls` alone is known too early.
   */
  claimSources?: (urls: readonly string[]) => boolean;
  /** Gives back what was claimed and then not attached. */
  releaseSources?: (urls: readonly string[]) => void;
  /**
   * The second and last try for a slot the first one left empty: everything
   * the first try looked at (its `tried`). The search asks for twice as many
   * results and skips those, so the next ones down get their look.
   */
  retryAfter?: readonly string[];
  /**
   * What is needed to look at an image for the answer written on it. Without
   * it (or with the check switched off) images are attached unlooked-at.
   */
  check?: {
    jobId: string;
    candidateId: string;
    question: string;
    acceptedAnswers: string[];
    voiceMimic?: {
      clipKind: 'speech' | 'sound-effect';
      characterOrSource: string;
      referenceTranscript?: string;
    };
  };
}

export interface MediaEnrichmentOutcome {
  /** Fields to `$set` on the candidate. Empty when nothing changed. */
  set: Record<string, unknown>;
  /** Slots that now hold a found image awaiting review. */
  resolved: string[];
  /** Slots still waiting, with the reason recorded on each. */
  unresolved: string[];
  /** Every picture or clip this pass looked at, for `retryAfter`. */
  tried: string[];
}

/**
 * Fills a candidate's awaited image slots with a real, found image (roadmap
 * §30.22 decision 2, step 6 — the part that used to say "not configured").
 *
 * For each slot that is still `planned`, may be retrieved, and whose candidate
 * says what the picture should show: ask discovery, download the best result
 * through the guarded ingestion, and write it into the slot and the draft. The
 * other results stay on the slot as suggestions.
 *
 * What this never does is decide. The image arrives unreviewed and with rights
 * `UNKNOWN`, so the candidate is exactly as blocked as before — by a pending
 * media review and a rights acknowledgment instead of by a missing file. A
 * person still approves every image; this only saves them finding it.
 *
 * It also never fails the job. A subject nobody photographed, a provider that
 * is down, a download that is refused — each leaves the slot `planned` with the
 * reason, and the reviewer uploads one by hand as before.
 */
@Injectable()
export class CandidateMediaEnrichmentService {
  private readonly logger = new Logger(CandidateMediaEnrichmentService.name);

  /** Bounded per-job counter enforcing `ENGINE_GEMINI_IMAGE_CLEAN_MAX_PER_JOB`. */
  private readonly geminiCleanCountsByJob = new Map<string, number>();

  /** When the next picture may be fetched: see `downloadTurn`. */
  private nextDownloadAt = 0;

  /** Library entries a running batch has taken: job → entry → question. */
  private readonly libraryClaims = new Map<string, Map<string, string>>();

  /** Replaced in tests; production waits for real. */
  pause: (ms: number) => Promise<void> = (ms) =>
    new Promise((done) => setTimeout(done, ms));

  constructor(
    private readonly discovery: MediaDiscoveryService,
    private readonly ingestion: EngineImageIngestionService,
    @Optional() private readonly visual?: MediaVisualCheckService,
    @Optional() private readonly library?: MediaLibraryService,
    @Optional() private readonly fandom?: FandomWikiDiscoveryProvider,
    @Optional() private readonly myInstants?: MyInstantsAudioDiscoveryProvider,
    @Optional() private readonly audioCheck?: MediaAudioCheckService,
    @Optional() private readonly audioIngestion?: EngineAudioIngestionService,
    @Optional()
    private readonly songPreviews?: ItunesSongPreviewDiscoveryProvider,
    @Optional() private readonly trimmer?: AudioTrimmerService,
    @Optional() private readonly youtube?: YoutubeSongSearchProvider,
    @Optional()
    private readonly imageTextCleaner?: GeminiImageTextCleanerProvider,
    @Optional() private readonly budget?: EngineBudgetService,
    @Optional() private readonly youtubeListen?: YoutubeListenService,
    @Optional() private readonly songSounds?: SongSoundClipService,
  ) {}

  /**
   * One Gemini text-clean, paid through the job's budget like every other
   * paid call: reserved before (failing closed on a missing price or an
   * exhausted cap, so nothing is sent), settled after. A failure settles as
   * billable, since the provider may have run the edit, unless the provider
   * refused the request.
   */
  private async budgetedGeminiClean<T>(
    jobId: string,
    reservationId: string,
    call: () => Promise<T>,
  ): Promise<T> {
    // Asked again and counted before the first wait: questions looking for
    // their pictures together must not all pass the job's cap.
    if (!this.canUseGeminiClean(jobId)) {
      throw new Error('this job has made every picture clean it may');
    }
    this.recordGeminiClean(jobId, 1);
    try {
      await this.budget!.reserve({
        reservationId,
        jobId,
        stage: 'media_edit',
        provider: GEMINI_IMAGE_CLEAN_PROVIDER,
        model: this.imageTextCleaner!.modelName,
        expected: { images: 1 },
      });
    } catch (error) {
      this.recordGeminiClean(jobId, -1);
      throw error;
    }
    try {
      const result = await call();
      await this.budget!.settle({ reservationId, imageCount: 1 }).catch(
        () => undefined,
      );
      return result;
    } catch (error) {
      const refused =
        (error as { definitelyNotBilled?: unknown })?.definitelyNotBilled ===
        true;
      await this.budget!.settle({
        reservationId,
        ...(refused ? { providerRejected: true } : { timedOut: true }),
      }).catch(() => undefined);
      throw error;
    }
  }

  private canUseGeminiClean(jobId: string | undefined): boolean {
    if (!this.imageTextCleaner?.isEnabled()) return false;
    const cap = this.imageTextCleaner.maxPerJob;
    if (cap <= 0) return false;
    const key = jobId ?? '__no_job__';
    return (this.geminiCleanCountsByJob.get(key) ?? 0) < cap;
  }

  private recordGeminiClean(jobId: string | undefined, by: 1 | -1): void {
    const key = jobId ?? '__no_job__';
    const next = (this.geminiCleanCountsByJob.get(key) ?? 0) + by;
    this.geminiCleanCountsByJob.set(key, next);
    if (this.geminiCleanCountsByJob.size > 200) {
      const oldest = this.geminiCleanCountsByJob.keys().next().value;
      if (oldest !== undefined) this.geminiCleanCountsByJob.delete(oldest);
    }
  }

  /**
   * Picture downloads leave a second apart across every question and batch,
   * not only within one question: most are Wikimedia's, which answers 429 to
   * a burst.
   */
  private async downloadTurn(): Promise<void> {
    const now = Date.now();
    const turn = Math.max(now, this.nextDownloadAt);
    this.nextDownloadAt = turn + DEFAULT_PAUSE_MS;
    if (turn > now) await this.pause(turn - now);
  }

  private claimEntry(
    check: MediaEnrichmentInput['check'],
    entryId: string,
  ): boolean {
    if (!check) return true;
    let claims = this.libraryClaims.get(check.jobId);
    if (!claims) {
      claims = new Map();
      this.libraryClaims.set(check.jobId, claims);
      if (this.libraryClaims.size > 200) {
        const oldest = this.libraryClaims.keys().next().value;
        if (oldest !== undefined) this.libraryClaims.delete(oldest);
      }
    }
    const holder = claims.get(entryId);
    if (holder && holder !== check.candidateId) return false;
    claims.set(entryId, check.candidateId);
    return true;
  }

  private releaseEntry(
    check: MediaEnrichmentInput['check'],
    entryId: string,
  ): void {
    if (check) this.libraryClaims.get(check.jobId)?.delete(entryId);
  }

  /** False when no discovery provider is switched on. */
  isAvailable(): boolean {
    return (
      this.discovery.isAvailable() ||
      Boolean(this.fandom) ||
      Boolean(this.myInstants) ||
      Boolean(this.songPreviews) ||
      Boolean(this.youtube)
    );
  }

  async enrich(input: MediaEnrichmentInput): Promise<MediaEnrichmentOutcome> {
    const tried = new Set<string>();
    const clock = new StepClock();
    const outcome = await this.enrichSlots(input, tried, clock);
    // A question whose picture was found, or looked for and missed. Searches,
    // looks and downloads overlap, so the steps can add up to more than `ms`.
    if (clock.used)
      this.logger.log({
        event: 'engine_picture_timing',
        jobId: input.check?.jobId,
        candidateId: input.check?.candidateId,
        ...(input.retryAfter ? { secondTry: true } : {}),
        found: outcome.resolved.length > 0,
        ...clock.summary(),
      });
    return { ...outcome, tried: [...tried] };
  }

  private async enrichSlots(
    input: MediaEnrichmentInput,
    tried: Set<string>,
    clock: StepClock,
  ): Promise<Omit<MediaEnrichmentOutcome, 'tried'>> {
    // A second try reaches further down the same lists.
    const reach = input.retryAfter ? 2 : 1;
    const requirements = resolveMediaRequirements({
      mechanicKey: input.mechanicKey,
      scopeKey: input.scopeKey,
      // Without this an image family under اقرأ خصمك resolves no slot, and
      // discovery never looks for the picture its question is about.
      familyModality: familyModalityOf(input.authoring),
      imageAcquisition: familyImageAcquisitionOf(input.authoring),
    });
    let plan: CandidateMediaSlot[] = input.mediaPlan.map((slot) => ({
      ...slot,
    }));
    let revision =
      typeof input.mediaReviewRevision === 'number'
        ? input.mediaReviewRevision
        : 0;
    const set: Record<string, unknown> = {};
    const resolved: string[] = [];
    const unresolved: string[] = [];
    let touched = false;

    for (const requirement of requirements) {
      const index = plan.findIndex(
        (slot) => slot.slotKey === requirement.slotKey,
      );
      const slot = plan[index];
      // Only a slot that is still waiting. One that holds an asset, a decision
      // or an acknowledgment belongs to whoever put it there.
      // An optional picture is planned as `skipped` (nothing waits for it),
      // but one the candidate asked for by name is still worth finding: the
      // لا تحرقها dish picture shown at the reveal.
      const wanted =
        slot?.status === 'planned' ||
        (slot?.status === 'skipped' &&
          !requirement.required &&
          requirement.mediaType === 'image' &&
          requirement.acquisition.includes('retrieve') &&
          mediaIntentOf(input.authoring, requirement.slotKey) !== null);
      if (!slot || !wanted || slot.asset?.url) continue;
      // The reviewer chose a clip and the fetch tool has not sent it yet.
      if (slot.pendingFetch) continue;
      if (requirement.mediaType === 'audio') {
        const offered = await this.offerAudio(
          input,
          requirement,
          plan,
          revision,
          tried,
        );
        if (!offered) continue;
        // A pinned YouTube clip: the source and window are already chosen, so
        // the slot goes straight to the owner's fetch tool, as if a reviewer
        // had picked it with its start second.
        if (offered.pendingFetch) {
          plan[index] = {
            ...slot,
            suggestions: offered.suggestions,
            pendingFetch: offered.pendingFetch,
            failureReason: offered.failureReason,
            failureDetail: null,
          };
          touched = true;
          unresolved.push(requirement.slotKey);
          continue;
        }
        if (offered.attached) {
          plan = offered.attached.mediaPlan;
          revision = offered.attached.mediaReviewRevision;
          set[`draft.${requirement.targetPath}`] = {
            type: requirement.mediaType,
            assets: [{ url: offered.attached.assetUrl }],
          };
          touched = true;
          resolved.push(requirement.slotKey);
          continue;
        }
        if (
          slot.failureReason !== offered.failureReason ||
          JSON.stringify(slot.suggestions ?? []) !==
            JSON.stringify(offered.suggestions)
        ) {
          plan[index] = {
            ...slot,
            suggestions: offered.suggestions,
            failureReason: offered.failureReason,
          };
          touched = true;
        }
        unresolved.push(requirement.slotKey);
        continue;
      }
      if (
        requirement.mediaType !== 'image' ||
        !requirement.acquisition.includes('retrieve')
      ) {
        continue;
      }

      const wait = (failureReason: string) => {
        if (slot.failureReason !== failureReason) {
          plan[index] = { ...slot, failureReason };
          touched = true;
        }
        unresolved.push(requirement.slotKey);
      };

      const intent = mediaIntentOf(input.authoring, requirement.slotKey);
      if (!intent) {
        wait('MEDIA_INTENT_MISSING');
        continue;
      }
      // A real-photo family (`photographOnly`, the Animals catalogs): every
      // picture attached is one a model looked at and found clear, of TV
      // size, and not a file another question in the batch already holds.
      const strict =
        intent.photographOnly === true || intent.placePhoto === true;
      // A close-up whose catalog part is unknown has nothing a look could
      // confirm, so no search is spent on it (animals prod-1).
      if (strict && intent.closeUp && !intent.requiredPart && !intent.pinned) {
        wait('MEDIA_CLOSE_UP_PART_UNKNOWN');
        continue;
      }
      const excluded = new Set([
        ...(input.excludeSourceUrls ?? []),
        ...(input.retryAfter ?? []),
      ]);
      const usable = (media: DiscoveredMedia): boolean =>
        media.provider === PINNED_MEDIA_PROVIDER ||
        (!excluded.has(media.downloadUrl) &&
          !excluded.has(media.originalUrl) &&
          (!strict ||
            photoLargeEnough(media.provider, media.width, media.height)));

      // A Scope about a game: the picture must come from inside the game.
      // The catalogued sources (Wikidata, Commons) hold photographs of the
      // real world, and their full-text search matches words like "World at
      // War" or "Ghost" in archive captions — staging job
      // 6b12e5bea5c86bd1e5fef490 attached a 1950s portrait as a Call of Duty
      // pistol and a tulip as a UAV. So only the web search is asked, and
      // nothing is attached unless a model has looked and confirmed it shows
      // this subject inside this game.
      const inGame = intent.pictureSubject;
      const rawColourTarget = (
        input.authoring as { colourTargetPart?: unknown } | null | undefined
      )?.colourTargetPart;
      const colourTargetPart =
        typeof rawColourTarget === 'string' && rawColourTarget.trim()
          ? rawColourTarget.trim()
          : undefined;

      // What a model saw written in each image it was shown. Empty when the
      // check is off; a missing entry always means "nobody looked".
      const looks = new Map<string, MediaVisualCheck>();
      // Looks on their way: a picture is paid for once, however many ask.
      const looking = new Map<string, Promise<MediaVisualCheck>>();
      const listedPhoto = Boolean(intent.photographOnly && intent.mustShow);
      // A place's photo is always looked at for its own question's words,
      // whoever approved it before and for whatever question.
      const ownLook = Boolean(intent.placePhoto || listedPhoto);
      // `ownerChosen`: a picture the owner picked for this subject (pinned on
      // the record, or uploaded to the library) is not asked whether it shows
      // the subject; the owner already answered that.
      const lookAt = async (
        imageUrl: string,
        ownerChosen = false,
        sourceTitle?: string,
      ): Promise<MediaVisualCheck | undefined> => {
        if (!input.check || !this.visual?.isAvailable()) return undefined;
        const known = looks.get(imageUrl) ?? looking.get(imageUrl);
        if (known) return known;
        const visual = this.visual;
        const check = input.check;
        const asked = clock.time('look', () =>
          visual.check({
            jobId: check.jobId,
            reservationKey: `${check.candidateId}:${requirement.slotKey}:${createHash(
              'sha256',
            )
              .update(imageUrl)
              .digest('hex')
              .slice(0, 16)}`,
            imageUrl,
            question: check.question,
            acceptedAnswers: check.acceptedAnswers,
            mustNotShow: intent.mustNotShow,
            // The owner's own picture is asked only whether it gives the answer
            // away, in a game Scope as elsewhere: prod job 6b247189 (Resident
            // Evil, 2026-12-18) lost the pinned Lightning Hawk to an in-game
            // subject check that judged it off-subject.
            ...(inGame && !ownerChosen
              ? {
                  inGameSubject: {
                    realm: inGame.realm,
                    name: intent.subject,
                    ...(intent.subjectAr ? { nameAr: intent.subjectAr } : {}),
                    title: inGame.title,
                    // A listed subject says itself what its picture shows.
                    ...(intent.webPhrase && intent.mustShow
                      ? {
                          description: intent.mustShow,
                          listedKind: intent.kind,
                        }
                      : intent.altText
                        ? { description: intent.altText }
                        : {}),
                  },
                }
              : ownerChosen
                ? {}
                : {
                    subject: {
                      name: intent.subject,
                      ...(intent.subjectAr ? { nameAr: intent.subjectAr } : {}),
                      ...((intent.mustShow ?? intent.altText)
                        ? { description: intent.mustShow ?? intent.altText }
                        : {}),
                      // The animal rules refuse every building, so a photo its
                      // list describes (عالم الدول) is asked what a place's
                      // photo is, and its list says which writing gives it away.
                      ...(listedPhoto
                        ? { realPhoto: true, writingByList: true }
                        : intent.photographOnly
                          ? { photographOnly: true }
                          : {}),
                      ...(intent.realPicture ? { realPicture: true } : {}),
                      ...(intent.pictureRule
                        ? { pictureRule: intent.pictureRule }
                        : {}),
                      ...(intent.placePhoto ? { realPhoto: true } : {}),
                      ...(intent.partFillsFrame
                        ? { partFillsFrame: true }
                        : {}),
                      ...(intent.closeUp ? { closeUp: true } : {}),
                      ...((intent.partFillsFrame || intent.closeUp) &&
                      intent.requiredPart
                        ? { requiredPart: intent.requiredPart }
                        : {}),
                      ...(intent.photographOnly && intent.species
                        ? { species: intent.species }
                        : {}),
                      ...(intent.distinctiveOf
                        ? { distinctiveOf: intent.distinctiveOf }
                        : {}),
                    },
                  }),
            ...(!inGame &&
            !ownerChosen &&
            (intent.species || intent.realPicture) &&
            sourceTitle
              ? { sourceTitle }
              : {}),
            ...(colourTargetPart ? { colourTargetPart } : {}),
          }),
        );
        looking.set(imageUrl, asked);
        const verdict = await asked;
        looks.set(imageUrl, verdict);
        return verdict;
      };
      const shown = (media: DiscoveredMedia) =>
        media.previewUrl ?? media.downloadUrl;
      const titleOf = (media: DiscoveredMedia) =>
        intent.realPicture && media.description
          ? `${media.title} — ${media.description}`
          : media.title;
      const look = (media: DiscoveredMedia) => {
        tried.add(media.downloadUrl);
        return lookAt(
          shown(media),
          media.provider === PINNED_MEDIA_PROVIDER,
          titleOf(media),
        );
      };
      /** Looks at each, in this order, a few at a time. */
      const lookAtAll = (offered: readonly DiscoveredMedia[]) =>
        runPool(
          offered.map((media) => async () => {
            await look(media);
          }),
          LOOKS_TOGETHER,
        );
      const suggest = async (
        offered: DiscoveredMedia[],
      ): Promise<CandidateMediaSuggestion[]> => {
        await lookAtAll(offered);
        // A picture a model judged to be something else — a real-world photo
        // offered for a game Scope — is not a choice worth showing.
        return offered
          .filter((media) => looks.get(shown(media))?.status !== 'off-subject')
          .map((media) => {
            const seen = looks.get(shown(media));
            return {
              ...toSuggestion(media),
              ...(seen ? { visualCheck: seen } : {}),
            };
          });
      };
      /** Nothing attached: record why, and offer everything that was found. */
      const offer = async (
        failureReason: string,
        offered: DiscoveredMedia[],
      ) => {
        plan[index] = {
          ...slot,
          failureReason,
          suggestions: await suggest(offered),
        };
        touched = true;
        unresolved.push(requirement.slotKey);
      };

      // The library's picture for this subject, uploaded by the Admin or kept
      // from a question they approved: already chosen, already stored, so
      // nothing is searched for or fetched.
      // A bank entry's own names are asked first, in this order, and the
      // first that names a row of this kind wins: the entry's subject and
      // answer, then the model's subject, then the entry's other accepted
      // spellings (GTA prod 2026-12-13: «Ganton locator map GTA San Andreas»
      // missed the Admin's «Ganton» map).
      const asked = pictureContextOf(intent, requirement.purpose);
      // A question about one exact picture takes no other of the same name.
      const held = intent.exactPicture
        ? []
        : ((await clock.time('library', async () =>
            this.library?.findAll(
              [
                ...(intent.libraryNames ?? []),
                intent.subject,
                intent.subjectAr,
                ...(intent.libraryAliases ?? []),
              ],
              intent.kind,
              {
                scopeKey: input.scopeKey,
                mechanicKey: input.mechanicKey,
                context: asked,
                ...(input.check
                  ? { candidateId: input.check.candidateId }
                  : {}),
              },
            ),
          )) ?? []);
      let fromLibrary = false;
      for (const owned of held) {
        const { url } = owned.asset;
        const source = owned.provenance?.sourceUrl;
        if (excluded.has(url) || (source && excluded.has(source))) continue;
        if (
          intent.placePhoto &&
          !noteStatesUsableLicence(owned.provenance?.licenceNote)
        )
          continue;
        if (
          strict &&
          owned.approval &&
          !photoLargeEnough(
            owned.provenance?.provider ?? '',
            owned.asset.width,
            owned.asset.height,
          )
        )
          continue;
        // Questions of one batch look for pictures together: the first to
        // reach an entry holds it.
        if (!this.claimEntry(input.check, owned.id)) continue;
        const addresses = source ? [source, url] : [url];
        if (input.claimSources?.(addresses) === false) {
          this.releaseEntry(input.check, owned.id);
          continue;
        }
        tried.add(url);
        // The owner's own upload is the owner's word that it is the real one.
        // A picture kept from another question was never asked.
        const askIfReal = Boolean(intent.realPicture && owned.approval);
        const clean =
          owned.approval &&
          !colourTargetPart &&
          !ownLook &&
          !askIfReal &&
          verdictStillHolds(owned.visualCheck, owned.approval.context, asked)
            ? owned.visualCheck
            : undefined;
        // Only a public address can be shown to a model; a local one is used
        // unlooked-at, which records as "nobody looked", never as clear.
        const isPublic = /^https:\/\//i.test(url);
        const seen =
          clean ??
          (isPublic
            ? await lookAt(
                url,
                // Approved for a looser family, it is asked what this one asks.
                !ownLook &&
                  !askIfReal &&
                  (!owned.approval ||
                    owned.approval.context.photographOnly ||
                    !asked.photographOnly),
              )
            : undefined);
        const usableOwned =
          seen?.status !== 'leaks' &&
          seen?.status !== 'off-subject' &&
          (!(ownLook || askIfReal) || seen?.status === 'clear') &&
          (!colourTargetPart ||
            !isPublic ||
            typeof seen?.extractedHue === 'number');
        // It shows the answer for this particular question: try the next.
        if (!usableOwned) {
          this.releaseEntry(input.check, owned.id);
          input.releaseSources?.(addresses);
          continue;
        }
        const next = replaceMediaSlotAsset(
          { mediaPlan: plan, mediaReviewRevision: revision },
          {
            requirement,
            expectedMediaReviewRevision: revision,
            asset: owned.asset,
            provenance: {
              acquisition: 'upload',
              provider: MEDIA_LIBRARY_PROVIDER,
              libraryEntryId: owned.id,
              ...(source ? { sourceUrl: source } : {}),
              ...(owned.provenance?.licenceNote
                ? { licenceNote: owned.provenance.licenceNote }
                : {}),
            },
            rights: owned.rights ?? { status: 'UNKNOWN', source: 'unrecorded' },
          },
        );
        plan = next.mediaPlan.map((entry) =>
          entry.slotKey === requirement.slotKey && seen
            ? { ...entry, visualCheck: seen }
            : entry,
        );
        revision = next.mediaReviewRevision;
        set[`draft.${requirement.targetPath}`] = {
          type: requirement.mediaType,
          assets: [
            {
              url,
              ...(intent.altText
                ? { altText: intent.altText.slice(0, 200) }
                : {}),
            },
          ],
        };
        if (colourTargetPart && typeof seen?.extractedHue === 'number') {
          set['draft.answerPayload.correctValue'] = seen.extractedHue;
        }
        touched = true;
        resolved.push(requirement.slotKey);
        fromLibrary = true;
        break;
      }
      if (fromLibrary) continue;

      let found: DiscoveredMedia[];
      let webAsked = false;
      if (intent.pinned) {
        // The owner's choice for this subject: fetched as it is. If it cannot
        // be fetched the slot waits with that reason; another picture is not
        // searched for in its place.
        found = [
          {
            provider: PINNED_MEDIA_PROVIDER,
            rank: 0,
            matchedPhrase: intent.subject,
            title: intent.subject,
            downloadUrl: intent.pinned.url,
            width: 0,
            height: 0,
            originalUrl: intent.pinned.url,
            pageUrl: intent.pinned.pageUrl,
            originalMimetype: '',
            licence: {
              name: intent.pinned.licence,
              url: null,
              attributionRequired: null,
            },
            author: intent.pinned.author ?? null,
            credit: null,
            subjectVerified: true,
          },
        ];
        webAsked = true;
      } else if (inGame) {
        // Ask Brave web search for both `in-game` and `in-anime` Scopes, and
        // exclude `wikia.nocookie.net` URLs: Fandom's CDN returns HTTP 403 to
        // cloud datacenter IPs (staging jobs `6b148136`, `6b15437f`, and
        // `6b156238`), so offering Fandom URLs as suggestions produces
        // unselectable 403 thumbnails in the Admin review UI.
        const rawWebFound = await clock.time('search', () =>
          this.webSearch(intent, reach),
        );
        const isWikiaHost = (item: DiscoveredMedia): boolean => {
          try {
            return /(?:^|\.)wikia\.nocookie\.net$/i.test(
              new URL(item.downloadUrl).hostname,
            );
          } catch {
            return false;
          }
        };
        found = rawWebFound
          .filter((item) => !isWikiaHost(item))
          .filter(usable)
          .slice(0, WEB_SUGGESTION_LIMIT);
        webAsked = true;
        if (found.length === 0) {
          wait(
            this.discovery.hasFallback()
              ? 'MEDIA_DISCOVERY_NO_RESULT'
              : 'MEDIA_DISCOVERY_UNAVAILABLE',
          );
          continue;
        }
      } else {
        try {
          const result = await clock.time('search', () =>
            this.discovery.discover({
              subject: intent.subject,
              // A descriptive subject finds nothing in the catalogues, which
              // match every word; its plain name and the catalog's search name
              // are asked after it (animals/wild round 2).
              alternatives: [
                ...plainSubjectPhrases(intent.subject),
                ...(intent.subjectAr ? [intent.subjectAr] : []),
                ...(intent.searchPhrases ?? []),
              ],
              // A crest with the club's name written on it is refused by the leak
              // screen, so searching the plain club name first spends the whole
              // limit on pictures that cannot be used. Leading with phrasings
              // that favour the mark alone costs nothing extra — the same limit,
              // the same vision checks — and changes what is offered first.
              ...(intent.kind === 'club-or-brand-mark' &&
              intent.mustNotShow.length
                ? { leadPhrases: markPhrasesWithoutText(intent.subject) }
                : {}),
              kind: intent.kind,
              ...(intent.placeArticle ? { article: intent.placeArticle } : {}),
              // A real-photo family looks at more pictures, none under TV size
              // (animals prod-1: a 600×400 dolphin, a 500 px Pexels page).
              ...(strict
                ? {
                    limit: PHOTO_DISCOVERY_LIMIT * reach,
                    minShortSide: PHOTO_DISCOVERY_MIN_SHORT_SIDE,
                  }
                : { limit: ENRICHMENT_DISCOVERY_LIMIT * reach }),
            }),
          );
          found = result.candidates.filter(usable);
          if (intent.placePhoto && found.length > 0) {
            found = found.filter(statesUsableLicence);
            if (found.length === 0) {
              wait('MEDIA_LICENCE_NOT_STATED');
              continue;
            }
          }
          if (found.length === 0) {
            const fromWeb = (
              await clock.time('search', () => this.webSearch(intent, reach))
            ).filter(usable);
            webAsked = true;
            found = fromWeb;
            // "Nobody could be asked" and "nothing exists" need different
            // actions from a reviewer, so they are different reasons.
            if (found.length === 0) {
              const everyProviderFailed =
                result.reports.length > 0 &&
                result.reports.every((report) => report.status === 'failed');
              wait(
                everyProviderFailed
                  ? 'MEDIA_DISCOVERY_UNAVAILABLE'
                  : 'MEDIA_DISCOVERY_NO_RESULT',
              );
              continue;
            }
          }
        } catch {
          wait('MEDIA_DISCOVERY_UNAVAILABLE');
          continue;
        }
      }

      // A mark is one specific drawing. A file named after the club is far
      // more often a match photo or a chart than its crest, so for a mark only
      // the catalogue's own choice counts.
      const nameIsEnough = intent.kind !== 'club-or-brand-mark';
      // Only a file tied to the subject may be attached unseen. The rest stay
      // on the slot as suggestions for the reviewer to choose from.
      // In a game Scope nothing is tied to the subject by its name alone: a
      // web page titled after a gun shows the real gun as often as the game's.
      // A real-photo family attaches nothing unseen at all (animals prod-1:
      // a bleeding rhino and a zoo goat went through `unchecked`).
      // The owner's pinned picture is tied to the subject by the owner, in a
      // game Scope too.
      const confident = found.filter(
        (media) =>
          media.provider === PINNED_MEDIA_PROVIDER ||
          (!inGame &&
            !colourTargetPart &&
            (media.subjectVerified === true ||
              (nameIsEnough &&
                titleNamesSubject(media.title, [
                  intent.subject,
                  intent.subjectAr,
                ])))),
      );
      // A look cannot tell one lake from another, so a place's photo is
      // attached only when its file names the place.
      if (intent.placePhoto) found = confident;
      // Owner, 2026-11-28: with nothing tied to the subject, the engine takes
      // its best guess rather than leaving the slot empty — the first picture
      // a model has looked at and found clear of the answer. The reviewer sees
      // picture, question and answer side by side before approving, and the
      // other pictures stay on the slot to swap in. A guess nobody looked at
      // is never attached.
      const guessed = confident.length === 0;
      let webFound: DiscoveredMedia[] | null = webAsked ? [] : null;
      const askWeb = async (): Promise<DiscoveredMedia[]> => {
        if (webFound === null)
          webFound = (
            await clock.time('search', () => this.webSearch(intent, reach))
          ).filter(usable);
        return webFound;
      };
      const pool = guessed ? [...found, ...(await askWeb())] : confident;
      const others = guessed
        ? []
        : found.filter((media) => !confident.includes(media));

      let attached: DiscoveredMedia | null = null;
      let lastFailure = 'MEDIA_RETRIEVAL_FAILED';
      let storageFailed = false;
      /** Tries each in turn; true once one is attached. */
      const tryAttach = async (
        candidates: readonly DiscoveredMedia[],
        mustBeClear: boolean,
        offeredAfter: () => DiscoveredMedia[],
      ): Promise<boolean> => {
        // Every one of these is looked at whatever happens: the first good one
        // is attached and the rest are offered beside it, or none is good. So
        // they are looked at together, and still taken in this order.
        const ahead = lookAtAll(candidates);
        // A look that throws is met by the loop below.
        ahead.catch(() => undefined);
        try {
          return await takeFirst(candidates, mustBeClear, offeredAfter);
        } finally {
          await ahead.catch(() => undefined);
        }
      };
      const takeFirst = async (
        candidates: readonly DiscoveredMedia[],
        mustBeClear: boolean,
        offeredAfter: () => DiscoveredMedia[],
      ): Promise<boolean> => {
        for (const media of candidates) {
          // The right subject with its name written across it is a spoiled
          // question; it stays a suggestion, flagged, and the next one is tried.
          // Exception: for `colour-hue` (character-colour-recall), the answer is
          // a 0..360° colour wheel hue — a character name or anime logo does not
          // reveal the hue, so an on-subject image with a measured hue is usable.
          const seenFirst = await look(media);
          const colourHueMeasured =
            Boolean(colourTargetPart) &&
            typeof seenFirst?.extractedHue === 'number';
          if (seenFirst?.status === 'leaks' && !colourHueMeasured) {
            lastFailure = 'MEDIA_ANSWER_VISIBLE';
            continue;
          }
          // Named after the subject and showing something else: the planet
          // for the chocolate bar. Its name earned it a look, not a place.
          if (seenFirst?.status === 'off-subject') {
            lastFailure = 'MEDIA_SUBJECT_NOT_SHOWN';
            continue;
          }
          if (
            mustBeClear &&
            seenFirst?.status !== 'clear' &&
            !(colourHueMeasured && seenFirst?.status === 'leaks')
          ) {
            lastFailure = 'MEDIA_DISCOVERY_NO_CONFIDENT_MATCH';
            continue;
          }
          if (colourTargetPart && !colourHueMeasured) {
            lastFailure = 'MEDIA_DISCOVERY_NO_CONFIDENT_MATCH';
            continue;
          }
          // Another question of the batch took this file meanwhile.
          const addresses = [media.downloadUrl, media.originalUrl];
          if (input.claimSources?.(addresses) === false) {
            lastFailure = 'MEDIA_DISCOVERY_NO_CONFIDENT_MATCH';
            continue;
          }
          await this.downloadTurn();
          const ingested = await clock.time('download', () =>
            this.ingestion.ingestRemote({
              url: media.downloadUrl,
              provenance: {
                provider: media.provider,
                licenceNote: licenceNoteOf(media),
              },
            }),
          );
          if (ingested.status !== 'resolved') {
            input.releaseSources?.(addresses);
            lastFailure = `MEDIA_RETRIEVAL_FAILED:${ingested.failureReason}`;
            // Storage is ours, not the image's: another image will not fix it.
            if (
              ingested.failureReason === 'STORAGE_NOT_DURABLE' ||
              ingested.failureReason === 'MEDIA_ENRICHMENT_DISABLED'
            ) {
              storageFailed = true;
              return false;
            }
            continue;
          }
          // The size a provider reports is its claim; the file decides.
          if (
            strict &&
            !photoLargeEnough(
              media.provider,
              ingested.asset.width,
              ingested.asset.height,
            )
          ) {
            input.releaseSources?.(addresses);
            lastFailure = 'MEDIA_IMAGE_TOO_SMALL';
            continue;
          }

          const next = replaceMediaSlotAsset(
            { mediaPlan: plan, mediaReviewRevision: revision },
            {
              requirement,
              expectedMediaReviewRevision: revision,
              asset: ingested.asset,
              provenance: ingested.provenance,
              rights: ingested.rights,
            },
          );
          const suggestions = await suggest(
            offeredAfter().filter((other) => other !== media),
          );
          const seen = looks.get(shown(media));
          plan = next.mediaPlan.map((entry) =>
            entry.slotKey === requirement.slotKey
              ? {
                  ...entry,
                  suggestions,
                  ...(seen ? { visualCheck: seen } : {}),
                }
              : entry,
          );
          revision = next.mediaReviewRevision;
          // The draft field the readiness gate compares the slot against, in
          // the canonical `ContentAssetDto` shape.
          set[`draft.${requirement.targetPath}`] = {
            type: requirement.mediaType,
            assets: [
              {
                url: ingested.asset.url,
                ...(intent.altText
                  ? { altText: intent.altText.slice(0, 200) }
                  : {}),
              },
            ],
          };
          if (colourTargetPart && typeof seen?.extractedHue === 'number') {
            set['draft.answerPayload.correctValue'] = seen.extractedHue;
          }
          attached = media;
          touched = true;
          resolved.push(requirement.slotKey);
          return true;
        }
        return false;
      };

      // A «which place, which dish?» picture is looked at before it is
      // attached, even when its title names the place: prod 6b2961cc
      // attached a Papa John's banner and a Hardee's sign unseen
      // (Food, 2026-12-21). A logo's file name says whose logo it is, never
      // that it is the real one.
      await tryAttach(
        pool,
        guessed ||
          strict ||
          Boolean(intent.distinctiveOf) ||
          intent.realPicture === true,
        () => [...pool, ...others],
      );
      // Every file named after the subject was refused for what it shows. The
      // rest of what was found, then the web, are each looked at, and the
      // first a model found clear is attached, as a guess is (owner,
      // 2026-11-28). Animals prod-1: the whale full photo was left empty with
      // three Commons suggestions on it marked `clear`.
      const confidentFailure = lastFailure;
      const judgedOut =
        confidentFailure === 'MEDIA_ANSWER_VISIBLE' ||
        confidentFailure === 'MEDIA_SUBJECT_NOT_SHOWN' ||
        confidentFailure === 'MEDIA_DISCOVERY_NO_CONFIDENT_MATCH' ||
        confidentFailure === 'MEDIA_IMAGE_TOO_SMALL';
      let fallbackTried = false;
      // A pinned picture is the owner's choice: nothing is searched for in its
      // place, even when it is refused.
      if (
        attached === null &&
        !guessed &&
        !storageFailed &&
        judgedOut &&
        !intent.pinned
      ) {
        fallbackTried = true;
        const fallback = [...others, ...(await askWeb())];
        await tryAttach(fallback, true, () => [...pool, ...fallback]);
      }

      // Last-resort fallback: if no clean image was found anywhere, take the
      // best on-subject candidate that failed ONLY because text/title/logo was
      // visible (`leaks`), send it to Gemini Image Clean (isolated budget key),
      // and re-verify the edited image with the existing visual check.
      // Paid, so never without a job to charge it to.
      const cleanJobId = input.check?.jobId;
      if (
        attached === null &&
        !storageFailed &&
        !colourTargetPart &&
        // A real place is shown as it was photographed.
        !intent.placePhoto &&
        cleanJobId &&
        this.budget &&
        this.canUseGeminiClean(cleanJobId)
      ) {
        const allCandidates: DiscoveredMedia[] = [];
        const seenUrls = new Set<string>();
        for (const candidate of [...pool, ...others, ...(webFound ?? [])]) {
          const urlKey = shown(candidate);
          if (seenUrls.has(urlKey)) continue;
          seenUrls.add(urlKey);
          allCandidates.push(candidate);
        }
        // Only a picture whose leak is writing (a text remover cannot hide
        // a thing that is shown) and that is not known to be of something
        // else. One the look confirmed is the subject comes first.
        const textLeaks = allCandidates.filter((candidate) => {
          const seen = looks.get(shown(candidate));
          return (
            seen?.status === 'leaks' &&
            seen.hasReadableText === true &&
            seen.depictsSubject !== false &&
            // A real logo or product: confirmed, and wrong only by its name.
            (!intent.realPicture || Boolean(inGame) || seen.cleanable === true)
          );
        });
        const leakingMedia =
          textLeaks.find(
            (candidate) => looks.get(shown(candidate))?.depictsSubject === true,
          ) ?? textLeaks[0];
        if (leakingMedia && this.imageTextCleaner) {
          const leakingSeen = looks.get(shown(leakingMedia));
          // One paid edit for each question the batch was asked for: its
          // second look and the questions written to replace it share the slot
          // number, so they share the edit, refused or not. The ledger keeps
          // the count, so a restart does not forget it.
          const slotIndex = (
            input.authoring as {
              assignedSlot?: { slotIndex?: unknown } | null;
            } | null
          )?.assignedSlot?.slotIndex;
          const editId = `${cleanJobId}:${
            typeof slotIndex === 'number'
              ? `slot-${slotIndex}`
              : (input.check?.candidateId ?? 'candidate')
          }:gemini-clean`;
          try {
            const edited = await this.budget.reservationIds(
              cleanJobId,
              'media_edit',
            );
            if (edited.includes(editId)) {
              throw new Error('this question has had its one paid edit');
            }
            if (
              input.claimSources?.([
                leakingMedia.downloadUrl,
                leakingMedia.originalUrl,
              ]) === false
            ) {
              throw new Error('another question of the batch has this picture');
            }
            await this.downloadTurn();
            const originalIngested = await clock.time('download', () =>
              this.ingestion.ingestRemote({
                url: leakingMedia.downloadUrl,
                provenance: {
                  provider: leakingMedia.provider,
                  licenceNote: licenceNoteOf(leakingMedia),
                },
              }),
            );
            const originalSizeOk =
              originalIngested.status === 'resolved' &&
              (!strict ||
                photoLargeEnough(
                  leakingMedia.provider,
                  originalIngested.asset.width,
                  originalIngested.asset.height,
                ));
            if (originalIngested.status === 'resolved' && originalSizeOk) {
              const originalStored = await this.ingestion.readStoredBytes(
                originalIngested.asset.url,
              );
              if (originalStored && originalStored.bytes.length > 0) {
                const cleaner = this.imageTextCleaner;
                const cleaned = await clock.time('edit', () =>
                  this.budgetedGeminiClean(cleanJobId, editId, () =>
                    cleaner.cleanLeakedText({
                      imageBytes: originalStored.bytes,
                      mimetype: originalStored.mimetype,
                      subject: intent.subject,
                      subjectAr: intent.subjectAr,
                      gameTitle: inGame?.title,
                      forbiddenTerms: [
                        ...intent.mustNotShow,
                        ...(input.check?.acceptedAnswers ?? []),
                      ],
                      leakedEvidence: leakingSeen?.evidence,
                      ...(intent.realPicture ? { nameOnly: true } : {}),
                    }),
                  ),
                );
                const cleanedIngested = await this.ingestion.ingestBytes({
                  bytes: cleaned.imageBytes,
                  acquisition: 'edit',
                  provenance: {
                    provider: cleaned.provider,
                    model: cleaned.model,
                    sourceUrl: leakingMedia.originalUrl,
                    licenceNote: licenceNoteOf(leakingMedia),
                  },
                });
                if (cleanedIngested.status === 'resolved') {
                  const visionUrl = /^https:\/\//i.test(
                    cleanedIngested.asset.url,
                  )
                    ? cleanedIngested.asset.url
                    : `data:${cleaned.mimetype};base64,${cleaned.imageBytes.toString('base64')}`;
                  const cleanedSeen = await lookAt(
                    visionUrl,
                    false,
                    titleOf(leakingMedia),
                  );
                  const cleanedVerified = this.visual?.isAvailable()
                    ? cleanedSeen?.status === 'clear'
                    : true;
                  if (cleanedVerified) {
                    const next = replaceMediaSlotAsset(
                      { mediaPlan: plan, mediaReviewRevision: revision },
                      {
                        requirement,
                        expectedMediaReviewRevision: revision,
                        asset: cleanedIngested.asset,
                        provenance: cleanedIngested.provenance,
                        rights: cleanedIngested.rights,
                      },
                    );
                    const suggestions = await suggest(
                      allCandidates.filter((other) => other !== leakingMedia),
                    );
                    plan = next.mediaPlan.map((entry) =>
                      entry.slotKey === requirement.slotKey
                        ? {
                            ...entry,
                            suggestions,
                            ...(cleanedSeen
                              ? { visualCheck: cleanedSeen }
                              : {}),
                          }
                        : entry,
                    );
                    revision = next.mediaReviewRevision;
                    set[`draft.${requirement.targetPath}`] = {
                      type: requirement.mediaType,
                      assets: [
                        {
                          url: cleanedIngested.asset.url,
                          ...(intent.altText
                            ? { altText: intent.altText.slice(0, 200) }
                            : {}),
                        },
                      ],
                    };
                    attached = leakingMedia;
                    touched = true;
                    resolved.push(requirement.slotKey);
                    this.logger.log({
                      event: 'engine_gemini_image_clean_attached',
                      jobId: input.check?.jobId,
                      candidateId: input.check?.candidateId,
                      subject: intent.subject,
                      model: cleaned.model,
                    });
                  } else {
                    lastFailure =
                      cleanedSeen?.status === 'leaks'
                        ? 'MEDIA_ANSWER_VISIBLE'
                        : 'MEDIA_SUBJECT_NOT_SHOWN';
                    this.logger.warn({
                      event: 'engine_gemini_image_clean_rejected',
                      jobId: input.check?.jobId,
                      candidateId: input.check?.candidateId,
                      subject: intent.subject,
                      status: cleanedSeen?.status ?? 'unchecked',
                      evidence: cleanedSeen?.evidence,
                    });
                  }
                }
              }
            }
          } catch (error) {
            this.logger.warn({
              event: 'engine_gemini_image_clean_failed',
              jobId: input.check?.jobId,
              candidateId: input.check?.candidateId,
              subject: intent.subject,
              reason: error instanceof Error ? error.message : String(error),
            });
          }
        }
      }

      if (attached === null) {
        if (guessed) {
          await offer(
            lastFailure === 'MEDIA_ANSWER_VISIBLE'
              ? 'MEDIA_ANSWER_VISIBLE_IN_ALL'
              : 'MEDIA_DISCOVERY_NO_CONFIDENT_MATCH',
            pool,
          );
        } else if (fallbackTried) {
          await offer(
            confidentFailure === 'MEDIA_ANSWER_VISIBLE'
              ? 'MEDIA_ANSWER_VISIBLE_IN_ALL'
              : 'MEDIA_DISCOVERY_NO_CONFIDENT_MATCH',
            [...found, ...(await askWeb())],
          );
        } else {
          wait(lastFailure);
        }
      }
    }

    if (!touched) return { set: {}, resolved, unresolved };
    return {
      set: {
        ...set,
        mediaPlan: plan,
        ...(resolved.length ? { mediaReviewRevision: revision } : {}),
      },
      resolved,
      unresolved,
    };
  }

  /**
   * Finds the clip an audio slot asks for and lets Gemini listen to it before
   * anyone else does — the same check every picture gets. One path for every
   * source: the Scope's Fandom wiki first (D-130), then the soundboard when it
   * is switched on. A clip Gemini confirms is stored and attached when the
   * server can keep its bytes (MP3 or PCM WAV); a confirmed Ogg is offered
   * first, since only the reviewer's browser can turn it into WAV. A clip
   * Gemini rejects is dropped. One it could not hear (no key, a refused
   * download, a failed call) is still offered for the reviewer to judge.
   * Null when the slot has nothing to look for, leaving it untouched.
   */
  private async offerAudio(
    input: MediaEnrichmentInput,
    requirement: ReturnType<typeof resolveMediaRequirements>[number],
    plan: CandidateMediaSlot[],
    revision: number,
    tried: Set<string>,
  ): Promise<{
    suggestions: CandidateMediaSuggestion[];
    failureReason: string;
    attached?: {
      mediaPlan: CandidateMediaSlot[];
      mediaReviewRevision: number;
      assetUrl: string;
    };
    pendingFetch?: CandidateMediaPendingFetch;
  } | null> {
    const intent = audioIntentOf(input.authoring, requirement.slotKey);
    if (!intent) return null;
    if (intent.songSound) {
      return this.offerSongSound(requirement, plan, revision, intent.songSound);
    }
    if (intent.storedClip) {
      return this.offerBombClip(
        input,
        requirement,
        plan,
        revision,
        intent,
        intent.storedClip,
      );
    }
    // A pinned «تقليد الصوت» clip: a person chose the recording and the
    // second. Nothing is searched and nothing is located, by ear or by model.
    if (intent.pinnedClip) {
      return this.offerPinnedClip(
        input,
        requirement,
        plan,
        revision,
        intent,
        intent.pinnedClip,
      );
    }
    if (intent.songPreview && intent.skipStore) {
      // A song the model named for a Scope of classics: the store's top
      // result is not trusted, so only the reviewer's YouTube pick counts.
      return (
        (await this.youtubeOffer(input, intent)) ?? {
          suggestions: [],
          failureReason: 'AUDIO_NOT_FOUND',
        }
      );
    }
    if (intent.songPreview) {
      const offered = await this.offerSongPart(
        input,
        requirement,
        plan,
        revision,
        intent,
        tried,
      );
      if (offered.attached) return offered;
      // The store has no usable recording of this song (a cartoon theme, an
      // old tape, a sheila): YouTube results go to the reviewer, who listens
      // and picks, unless one of them clearly leads.
      return (await this.youtubeOffer(input, intent)) ?? offered;
    }
    const found = await this.offerWikiAudio(
      input,
      requirement,
      plan,
      revision,
      intent,
      tried,
    );
    if (!intent.youtubeSearch || found?.attached) return found;
    // A game Scope that takes its sounds from YouTube (`game-youtube`): the
    // wiki attached nothing, so YouTube results for the cue are offered after
    // whatever the wiki found. Nothing is attached without the reviewer's
    // pick and start second; the local fetch service brings the clip.
    const videos = await this.gameSoundSuggestions(intent);
    if (!videos.length) return found;
    const suggestions = [...(found?.suggestions ?? []), ...videos];
    const heard = await this.listenToResults(input, intent, videos);
    return heard.pendingFetch
      ? {
          suggestions,
          failureReason: MEDIA_AWAITING_LOCAL_FETCH,
          pendingFetch: heard.pendingFetch,
        }
      : { suggestions, failureReason: 'AUDIO_PICK_REQUIRED' };
  }

  /** A Music sound question: its songs joined by the engine, nothing heard. */
  private async offerSongSound(
    requirement: ReturnType<typeof resolveMediaRequirements>[number],
    plan: CandidateMediaSlot[],
    revision: number,
    sound: SongSoundIntent,
  ): Promise<{
    suggestions: CandidateMediaSuggestion[];
    failureReason: string;
    attached?: {
      mediaPlan: CandidateMediaSlot[];
      mediaReviewRevision: number;
      assetUrl: string;
    };
  }> {
    const none = (failureReason: string) => ({
      suggestions: [],
      failureReason,
    });
    if (!this.songSounds || !this.audioIngestion)
      return none('SONG_AUDIO_UNAVAILABLE');
    const made = await this.songSounds.make(sound);
    if (made.status === 'failed') return none(made.failureReason);
    const ingested = await this.audioIngestion.ingestBytes(made.clip);
    if (ingested.status !== 'resolved') return none(ingested.failureReason);
    const state = replaceMediaSlotAsset(
      { mediaPlan: plan, mediaReviewRevision: revision },
      {
        requirement,
        expectedMediaReviewRevision: revision,
        asset: ingested.asset,
        provenance: {
          ...ingested.provenance,
          acquisition: 'retrieve',
          provider: SONG_SOUND_PROVIDER,
          licenceNote: made.licenceNote,
        },
        rights: ingested.rights,
      },
    );
    return {
      suggestions: [],
      failureReason: '',
      attached: { ...state, assetUrl: ingested.asset.url },
    };
  }

  /**
   * القنبلة's three seconds, cut from the clip a person approved for the same
   * song's «من أول نغمة» question. Heard twice: once to choose the window,
   * once on the finished clip, so no answer is sung in what the room hears.
   * Anything unheard or doubtful gets no clip, and the question is dropped.
   */
  private async offerBombClip(
    input: MediaEnrichmentInput,
    requirement: ReturnType<typeof resolveMediaRequirements>[number],
    plan: CandidateMediaSlot[],
    revision: number,
    intent: NonNullable<ReturnType<typeof audioIntentOf>>,
    source: CandidateStoredClip,
  ): Promise<{
    suggestions: CandidateMediaSuggestion[];
    failureReason: string;
    attached?: {
      mediaPlan: CandidateMediaSlot[];
      mediaReviewRevision: number;
      assetUrl: string;
    };
  }> {
    const none = (failureReason: string) => ({
      suggestions: [],
      failureReason,
    });
    const answers = intent.avoidSungTitles ?? [];
    if (
      !this.trimmer?.isAvailable() ||
      !this.audioIngestion ||
      !this.audioCheck?.isAvailable() ||
      !answers.length
    ) {
      return none('BOMB_CLIP_UNCHECKED');
    }
    const heard = {
      jobId: input.check?.jobId,
      mimetype: 'audio/mpeg' as const,
      clipTitle: intent.subject,
      answers,
    };
    const scope = `${input.check?.candidateId ?? 'cand'}:${requirement.slotKey}`;
    let clip: Buffer;
    let window: { startSeconds: number; seconds: number };
    try {
      const stored = await this.ingestion.readStoredBytes(source.url);
      if (!stored) return none('BOMB_CLIP_SOURCE_MISSING');
      const recording = await this.trimmer.toMp3(stored.bytes);
      const located = await this.audioCheck.locateBombClip({
        ...heard,
        reservationKey: `${scope}:bomb-clip:${source.contentItemId}`,
        audioBytes: recording,
        mode: source.mode,
        line: source.line,
        sourceSeconds: await this.trimmer.durationSeconds(recording),
      });
      if (located.status !== 'located') return none(located.reason);
      window = located;
      clip = await this.trimmer.cutMp3(recording, {
        startSeconds: located.startSeconds,
        durationSeconds: Math.min(located.seconds, BOMB_MAX_CLIP_SECONDS),
      });
    } catch (error) {
      this.logger.warn(
        `bomb clip cut failed (${intent.subject}): ${error instanceof Error ? error.message : String(error)}`,
      );
      return none(
        error instanceof SilentClipError
          ? 'SONG_CLIP_SILENT'
          : 'PINNED_CLIP_CUT_FAILED',
      );
    }
    const clear = await this.audioCheck.bombClipIsClear({
      ...heard,
      reservationKey: `${scope}:bomb-clip-clear:${source.contentItemId}`,
      audioBytes: clip,
    });
    if (!clear) {
      return none(
        clear === null ? 'BOMB_CLIP_UNCHECKED' : 'BOMB_CLIP_ANSWER_HEARD',
      );
    }
    const ingested = await this.audioIngestion.ingestBytes(clip);
    if (ingested.status !== 'resolved') return none(ingested.failureReason);
    const next = replaceMediaSlotAsset(
      { mediaPlan: plan, mediaReviewRevision: revision },
      {
        requirement,
        expectedMediaReviewRevision: revision,
        asset: ingested.asset,
        provenance: {
          ...ingested.provenance,
          acquisition: 'retrieve',
          provider: 'first-note-clip',
          licenceNote: `cut from the approved clip of question ${source.contentItemId} · ${intent.subject} · ${window.startSeconds}s +${window.seconds}s`,
        },
        rights: ingested.rights,
      },
    );
    return {
      suggestions: [],
      failureReason: '',
      attached: {
        mediaPlan: next.mediaPlan,
        mediaReviewRevision: next.mediaReviewRevision,
        assetUrl: ingested.asset.url,
      },
    };
  }

  /**
   * A pinned clip (`voice-mimic-clips.data.ts`), cut at its own window.
   *
   * A YouTube source cannot be fetched by this host, so the slot is handed to
   * the owner's fetch tool with the video and the exact window already
   * chosen; the server cuts that window when the recording arrives. A store
   * source is the track's own preview, cut here at the window. When both are
   * pinned, YouTube wins: the window was timed on the full recording.
   * Failing either way, the slot waits for a reviewer: never a search.
   */
  private async offerPinnedClip(
    input: MediaEnrichmentInput,
    requirement: ReturnType<typeof resolveMediaRequirements>[number],
    plan: CandidateMediaSlot[],
    revision: number,
    intent: NonNullable<ReturnType<typeof audioIntentOf>>,
    pinned: CandidatePinnedAudioClip,
  ): Promise<{
    suggestions: CandidateMediaSuggestion[];
    failureReason: string;
    attached?: {
      mediaPlan: CandidateMediaSlot[];
      mediaReviewRevision: number;
      assetUrl: string;
    };
    pendingFetch?: CandidateMediaPendingFetch;
  }> {
    const title = intent.subjectAr || intent.subject;
    if (pinned.youtubeVideoId) {
      const url = youtubeWatchUrl(pinned.youtubeVideoId);
      return {
        // The upload route takes only a recording the slot proposed.
        suggestions: [
          {
            provider: YOUTUBE_AUDIO_PROVIDER,
            title,
            downloadUrl: url,
            pageUrl: url,
            width: 0,
            height: 0,
            licenceNote: YOUTUBE_LICENCE_NOTE,
            mediaType: 'audio' as const,
          },
        ],
        failureReason: MEDIA_AWAITING_LOCAL_FETCH,
        pendingFetch: {
          provider: YOUTUBE_AUDIO_PROVIDER,
          downloadUrl: url,
          title,
          startSeconds: pinned.startSeconds,
          durationSeconds: pinned.durationSeconds,
          chosenBy: `${pinned.exactLength ? 'pinned-exact-sound' : 'pinned-voice-mimic'}:${pinned.key}`,
          chosenAt: new Date().toISOString(),
        },
      };
    }
    const none = (failureReason: string) => ({
      suggestions: [],
      failureReason,
    });
    if (pinned.directAudioUrl) {
      if (!this.trimmer?.isAvailable() || !this.audioIngestion) {
        return none('DIRECT_AUDIO_UNAVAILABLE');
      }
      let clip: Buffer;
      try {
        const res = await fetch(pinned.directAudioUrl, {
          headers: {
            'User-Agent': 'AkwaanAudioCurator/1.0 (https://playakwaan.com)',
          },
          signal: AbortSignal.timeout(20_000),
        });
        if (!res.ok) {
          this.logger.warn(
            `pinned direct audio fetch HTTP ${res.status} (${pinned.key})`,
          );
          return none('AUDIO_SEARCH_FAILED');
        }
        const rawBytes = Buffer.from(await res.arrayBuffer());
        const mp3 = await this.trimmer.toMp3(rawBytes);
        clip = await this.trimmer.cutMp3(mp3, {
          startSeconds: pinned.startSeconds,
          durationSeconds: pinned.durationSeconds,
        });
      } catch (error) {
        this.logger.warn(
          `pinned direct audio cut failed (${pinned.key}): ${error instanceof Error ? error.message : String(error)}`,
        );
        return none('PINNED_CLIP_CUT_FAILED');
      }
      const ingested = await this.audioIngestion.ingestBytes(clip);
      if (ingested.status !== 'resolved') return none(ingested.failureReason);
      const next = replaceMediaSlotAsset(
        { mediaPlan: plan, mediaReviewRevision: revision },
        {
          requirement,
          expectedMediaReviewRevision: revision,
          asset: ingested.asset,
          provenance: {
            ...ingested.provenance,
            acquisition: 'retrieve',
            provider: 'open-audio',
            sourceUrl: pinned.pageUrl ?? pinned.directAudioUrl,
            licenceNote: `${pinned.licenceNote ?? 'Open licence'} · ${title} · pinned ${pinned.key} · ${pinned.startSeconds}s +${pinned.durationSeconds}s`,
          },
          rights: ingested.rights,
        },
      );
      return {
        suggestions: [],
        failureReason: '',
        attached: {
          mediaPlan: next.mediaPlan,
          mediaReviewRevision: next.mediaReviewRevision,
          assetUrl: ingested.asset.url,
        },
      };
    }
    if (
      !pinned.itunesTrackId ||
      !this.songPreviews ||
      !this.trimmer?.isAvailable() ||
      !this.audioIngestion
    ) {
      return none('SONG_AUDIO_UNAVAILABLE');
    }
    let track:
      | Awaited<
          ReturnType<ItunesSongPreviewDiscoveryProvider['lookupTracks']>
        >[number]
      | undefined;
    try {
      [track] = await this.songPreviews.lookupTracks([pinned.itunesTrackId]);
    } catch (error) {
      this.logger.warn(
        `pinned track lookup failed (${pinned.key}): ${error instanceof Error ? error.message : String(error)}`,
      );
      return none('AUDIO_SEARCH_FAILED');
    }
    if (!track?.previewUrl) return none('AUDIO_NOT_FOUND');
    const clipTitle = `${track.trackName} — ${track.artistName}`;
    let clip: Buffer;
    try {
      const preview = await this.trimmer.toMp3(
        await this.songPreviews.fetchPreviewBytes(track.previewUrl),
      );
      clip = await this.trimmer.cutMp3(preview, {
        startSeconds: pinned.startSeconds,
        durationSeconds: pinned.durationSeconds,
      });
    } catch (error) {
      this.logger.warn(
        `pinned clip cut failed (${pinned.key}, ${clipTitle}): ${error instanceof Error ? error.message : String(error)}`,
      );
      return none('PINNED_CLIP_CUT_FAILED');
    }
    const ingested = await this.audioIngestion.ingestBytes(clip);
    if (ingested.status !== 'resolved') return none(ingested.failureReason);
    const next = replaceMediaSlotAsset(
      { mediaPlan: plan, mediaReviewRevision: revision },
      {
        requirement,
        expectedMediaReviewRevision: revision,
        asset: ingested.asset,
        provenance: {
          ...ingested.provenance,
          acquisition: 'retrieve',
          provider: ITUNES_SONG_PREVIEW_PROVIDER,
          sourceUrl: track.trackViewUrl,
          licenceNote: `${ITUNES_PREVIEW_LICENCE_NOTE} · ${clipTitle} · pinned ${pinned.key} · ${pinned.startSeconds}s +${pinned.durationSeconds}s`,
        },
        rights: ingested.rights,
      },
    );
    return {
      suggestions: [],
      failureReason: '',
      attached: {
        mediaPlan: next.mediaPlan,
        mediaReviewRevision: next.mediaReviewRevision,
        assetUrl: ingested.asset.url,
      },
    };
  }

  /**
   * The Scope's Fandom wiki first (D-130), then the soundboard when it is
   * switched on, each clip heard by Gemini when it can be. Null when neither
   * source is configured for this slot.
   */
  private async offerWikiAudio(
    input: MediaEnrichmentInput,
    requirement: ReturnType<typeof resolveMediaRequirements>[number],
    plan: CandidateMediaSlot[],
    revision: number,
    intent: NonNullable<ReturnType<typeof audioIntentOf>>,
    tried: Set<string>,
  ): Promise<{
    suggestions: CandidateMediaSuggestion[];
    failureReason: string;
    attached?: {
      mediaPlan: CandidateMediaSlot[];
      mediaReviewRevision: number;
      assetUrl: string;
    };
  } | null> {
    const fandom = intent.fandomWiki ? this.fandom : undefined;
    if (!fandom && !this.myInstants) return null;

    const auditionEnabled = Boolean(this.audioCheck?.isAvailable());
    const heard = new Set(input.retryAfter ?? []);
    const searchLimit =
      (auditionEnabled ? AUDIO_AUDITION_FETCH_LIMIT : AUDIO_SUGGESTION_LIMIT) *
      (input.retryAfter ? 2 : 1);
    let searchFailed = false;
    let clips: AudioClipCandidate[] = [];

    if (fandom && intent.fandomWiki) {
      const wiki = intent.fandomWiki;
      try {
        const files = await fandom.searchAudioOnWiki(wiki, intent.subject, {
          limit: searchLimit,
        });
        clips = files.map((file) => ({
          suggestion: {
            provider: FANDOM_WIKI_PROVIDER,
            title: file.title,
            downloadUrl: file.url,
            pageUrl: file.pageUrl,
            width: 0,
            height: 0,
            licenceNote: `${wiki}.fandom.com`,
            previewUrl: file.url,
            mediaType: 'audio' as const,
            mimetype: file.mimetype,
          },
          fetchBytes: () =>
            fandom.fetchAudioBytes(file.url, {
              maxBytes: AUDIO_AUDITION_MAX_BYTES,
            }),
        }));
      } catch (error) {
        searchFailed = true;
        this.logger.warn(
          `audio search on ${wiki} failed: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    if (clips.length === 0 && this.myInstants) {
      const myInstants = this.myInstants;
      try {
        const found = await myInstants.searchAudio(
          { subject: intent.subject, cue: intent.cue },
          { limit: searchLimit },
        );
        clips = found.map((clip) => ({
          suggestion: {
            provider: MYINSTANTS_AUDIO_PROVIDER,
            title: clip.title,
            downloadUrl: clip.url,
            pageUrl: clip.pageUrl,
            width: 0,
            height: 0,
            licenceNote: 'myinstants.com',
            previewUrl: clip.url,
            mediaType: 'audio' as const,
            mimetype: clip.mimetype,
          },
          fetchBytes: () =>
            myInstants.fetchAudioBytes(clip.url, {
              maxBytes: MYINSTANTS_MAX_AUDITION_BYTES,
            }),
        }));
      } catch (error) {
        searchFailed = true;
        this.logger.warn(
          `audio search on myinstants failed: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    clips = clips.filter(
      ({ suggestion }) => !heard.has(suggestion.downloadUrl),
    );
    if (clips.length === 0) {
      return {
        suggestions: [],
        failureReason: searchFailed ? 'AUDIO_SEARCH_FAILED' : 'AUDIO_NOT_FOUND',
      };
    }
    if (!auditionEnabled) {
      return {
        suggestions: clips
          .slice(0, AUDIO_SUGGESTION_LIMIT)
          .map((clip) => clip.suggestion),
        failureReason: 'AUDIO_PICK_REQUIRED',
      };
    }

    const verified: CandidateMediaSuggestion[] = [];
    const unchecked: CandidateMediaSuggestion[] = [];
    let checked = 0;
    for (const clip of clips) {
      const { suggestion } = clip;
      if (checked >= AUDIO_AUDITION_MAX_CHECKS) {
        unchecked.push(suggestion);
        continue;
      }
      let bytes: Buffer | null = null;
      try {
        bytes = await clip.fetchBytes();
      } catch (error) {
        this.logger.warn(
          `audio download for audition failed (${suggestion.title}): ${error instanceof Error ? error.message : String(error)}`,
        );
      }
      const mimetype = bytes ? auditionMimeOf(bytes) : null;
      if (!bytes || !mimetype || bytes.length < AUDIO_AUDITION_MIN_BYTES) {
        // Not heard: the server could not get a playable file. The reviewer's
        // browser may still play it, so it is offered rather than dropped.
        unchecked.push(suggestion);
        continue;
      }
      checked += 1;
      tried.add(suggestion.downloadUrl);
      const verdict = await this.audioCheck!.check({
        jobId: input.check?.jobId,
        reservationKey: `${input.check?.candidateId ?? 'cand'}:${requirement.slotKey}:${createHash('sha256').update(suggestion.downloadUrl).digest('hex').slice(0, 12)}`,
        audioBytes: bytes,
        mimetype,
        clipTitle: suggestion.title,
        promptAr: input.check?.question ?? '',
        characterOrSource:
          input.check?.voiceMimic?.characterOrSource ||
          intent.subjectAr ||
          intent.subject,
        referenceTranscript: input.check?.voiceMimic?.referenceTranscript,
        clipKind: input.check?.voiceMimic?.clipKind ?? 'speech',
        audioCue: intent.cue,
        sourceContext: intent.sourceContext,
      });
      if (verdict.status === 'rejected') continue;
      if (verdict.status === 'unchecked') {
        unchecked.push(suggestion);
        continue;
      }
      // The first clip the model heard and confirmed clearly leads: it is
      // attached. The store keeps no Ogg, so one is made an MP3 first where
      // ffmpeg is there; without it the reviewer's browser still converts it.
      const playable =
        mimetype === 'audio/ogg' ? await this.oggAsMp3(bytes) : bytes;
      if (this.audioIngestion && playable) {
        const ingested = await this.audioIngestion.ingestBytes(playable);
        if (ingested.status === 'resolved') {
          const next = replaceMediaSlotAsset(
            { mediaPlan: plan, mediaReviewRevision: revision },
            {
              requirement,
              expectedMediaReviewRevision: revision,
              asset: ingested.asset,
              provenance: {
                ...ingested.provenance,
                acquisition: 'retrieve',
                provider: suggestion.provider,
                sourceUrl: suggestion.downloadUrl,
                licenceNote: suggestion.licenceNote,
              },
              rights: ingested.rights,
            },
          );
          return {
            suggestions: [],
            failureReason: '',
            attached: {
              // The other clips stay on the card, so the owner can change it.
              mediaPlan: withSuggestions(
                next.mediaPlan,
                requirement.slotKey,
                clips
                  .map((entry) => entry.suggestion)
                  .filter((entry) => entry !== suggestion)
                  .slice(0, AUDIO_SUGGESTION_LIMIT),
              ),
              mediaReviewRevision: next.mediaReviewRevision,
              assetUrl: ingested.asset.url,
            },
          };
        }
      }
      verified.push(suggestion);
    }

    const offered = [...verified, ...unchecked].slice(
      0,
      AUDIO_SUGGESTION_LIMIT,
    );
    return {
      suggestions: offered,
      failureReason: offered.length ? 'AUDIO_PICK_REQUIRED' : 'AUDIO_NOT_FOUND',
    };
  }

  /**
   * The Music World's clips: the part of a real song a question asks players
   * to sing. The song's official store preview is found, Gemini listens to it
   * to confirm it is the original song and to say where that part is, and
   * ffmpeg cuts that window. The clip is attached unreviewed with its rights
   * marked advisory (D-012); the reviewer still approves it. Nothing found
   * leaves the slot for a reviewer to upload, as every audio slot was before.
   */
  private async offerSongPart(
    input: MediaEnrichmentInput,
    requirement: ReturnType<typeof resolveMediaRequirements>[number],
    plan: CandidateMediaSlot[],
    revision: number,
    intent: NonNullable<ReturnType<typeof audioIntentOf>>,
    tried: Set<string>,
  ): Promise<{
    suggestions: CandidateMediaSuggestion[];
    failureReason: string;
    attached?: {
      mediaPlan: CandidateMediaSlot[];
      mediaReviewRevision: number;
      assetUrl: string;
    };
  }> {
    const none = (failureReason: string) => ({
      suggestions: [],
      failureReason,
    });
    // من أول نغمة keeps the preview's opening as it is: nothing to locate, so
    // no listening model is needed (or paid for).
    const opening = intent.openingClipSeconds;
    if (
      !this.songPreviews ||
      !this.trimmer?.isAvailable() ||
      !this.audioIngestion ||
      (!opening && !this.audioCheck?.isAvailable())
    ) {
      return none('SONG_AUDIO_UNAVAILABLE');
    }

    // The song was chosen from the engine's catalog: its clip comes from
    // that exact track, never from a search that may land on another song.
    if (opening && intent.songTrack) {
      return this.attachSongOpening(
        input,
        requirement,
        plan,
        revision,
        intent,
        [intent.songTrack],
        opening,
      );
    }
    let songs: Awaited<
      ReturnType<ItunesSongPreviewDiscoveryProvider['searchSongs']>
    >;
    try {
      songs = await this.songPreviews.searchSongs(
        {
          // "Al Amaken - Mohammed Abdu" searches better without the dash.
          term: intent.subject.replace(/\s+[-–—]\s+/g, ' '),
          ...(intent.subjectAr
            ? { termAr: intent.subjectAr.replace(/\s+[-–—]\s+/g, ' ') }
            : {}),
        },
        { limit: SONG_PREVIEW_MAX_CHECKS * (input.retryAfter ? 2 : 1) },
      );
    } catch (error) {
      this.logger.warn(
        `song preview search failed (${intent.subject}): ${error instanceof Error ? error.message : String(error)}`,
      );
      return none('AUDIO_SEARCH_FAILED');
    }
    const heard = new Set(input.retryAfter ?? []);
    songs = songs.filter((song) => !heard.has(song.previewUrl));
    for (const song of songs) tried.add(song.previewUrl);
    if (!songs.length) return none('AUDIO_NOT_FOUND');
    if (opening) {
      return this.attachSongOpening(
        input,
        requirement,
        plan,
        revision,
        intent,
        songs,
        opening,
      );
    }
    const audioCheck = this.audioCheck!;

    for (const song of songs.slice(0, SONG_PREVIEW_MAX_CHECKS)) {
      const clipTitle = `${song.trackName} — ${song.artistName}`;
      let preview: Buffer;
      try {
        preview = await this.trimmer.toMp3(
          await this.songPreviews.fetchPreviewBytes(song.previewUrl),
        );
      } catch (error) {
        this.logger.warn(
          `song preview unusable (${clipTitle}): ${error instanceof Error ? error.message : String(error)}`,
        );
        continue;
      }
      const previewSeconds = (preview.length * 8) / TRIMMED_MP3_BITS_PER_SECOND;
      const located = await audioCheck.locateSongPart({
        jobId: input.check?.jobId,
        reservationKey: `${input.check?.candidateId ?? 'cand'}:${requirement.slotKey}:song:${createHash('sha256').update(song.previewUrl).digest('hex').slice(0, 12)}`,
        audioBytes: preview,
        mimetype: 'audio/mpeg',
        clipTitle,
        songTitle: intent.subjectAr
          ? `${intent.subject} (${intent.subjectAr})`
          : intent.subject,
        artist: input.check?.voiceMimic?.characterOrSource || song.artistName,
        partCue: intent.cue,
        referenceTranscript: input.check?.voiceMimic?.referenceTranscript,
        previewSeconds,
      });
      if (
        located.status !== 'located' ||
        located.startSeconds === undefined ||
        located.durationSeconds === undefined
      ) {
        continue;
      }
      let clip: Buffer;
      try {
        clip = await this.trimmer.cutMp3(preview, {
          startSeconds: located.startSeconds,
          durationSeconds: located.durationSeconds,
        });
      } catch (error) {
        this.logger.warn(
          `song part cut failed (${clipTitle}): ${error instanceof Error ? error.message : String(error)}`,
        );
        continue;
      }
      const ingested = await this.audioIngestion.ingestBytes(clip);
      if (ingested.status !== 'resolved') continue;
      const next = replaceMediaSlotAsset(
        { mediaPlan: plan, mediaReviewRevision: revision },
        {
          requirement,
          expectedMediaReviewRevision: revision,
          asset: ingested.asset,
          provenance: {
            ...ingested.provenance,
            acquisition: 'retrieve',
            provider: ITUNES_SONG_PREVIEW_PROVIDER,
            sourceUrl: song.trackViewUrl,
            licenceNote: `${ITUNES_PREVIEW_LICENCE_NOTE} · ${clipTitle} · ${located.startSeconds}s +${located.durationSeconds}s`,
          },
          rights: ingested.rights,
        },
      );
      return {
        suggestions: [],
        failureReason: '',
        attached: {
          mediaPlan: next.mediaPlan,
          mediaReviewRevision: next.mediaReviewRevision,
          assetUrl: ingested.asset.url,
        },
      };
    }
    return none('SONG_PART_NOT_FOUND');
  }

  /**
   * من أول نغمة: the first `seconds` of the best-matching song's preview. The
   * song whose store title matches the authored one is preferred; failing
   * that the store's top result, which the reviewer hears before approving.
   */
  private async attachSongOpening(
    input: MediaEnrichmentInput,
    requirement: ReturnType<typeof resolveMediaRequirements>[number],
    plan: CandidateMediaSlot[],
    revision: number,
    intent: NonNullable<ReturnType<typeof audioIntentOf>>,
    songs: Awaited<
      ReturnType<ItunesSongPreviewDiscoveryProvider['searchSongs']>
    >,
    seconds: number,
  ): Promise<{
    suggestions: CandidateMediaSuggestion[];
    failureReason: string;
    attached?: {
      mediaPlan: CandidateMediaSlot[];
      mediaReviewRevision: number;
      assetUrl: string;
    };
  }> {
    // A store result older than the floor is an older song of the same name
    // (or the song itself is too old to ask about): never its clip.
    const exact = Boolean(intent.songTrack);
    const floor = exact ? undefined : intent.minReleaseYear;
    const recent = floor
      ? songs.filter(
          (song) => song.releaseYear === undefined || song.releaseYear >= floor,
        )
      : songs;
    if (!recent.length) {
      return { suggestions: [], failureReason: 'SONG_TOO_OLD' };
    }
    const titles = [intent.subject, intent.subjectAr]
      .map((subject) => songTitleKey(subject?.split(/\s+[-–—]\s+/)[0]))
      .filter(Boolean);
    // A search result is the song only when its title is the song's title.
    // The first staging batch attached the top result whatever it was, and
    // a short title ("Ya") was "contained" in many: wrong songs shipped.
    const matches = (trackName: string) => {
      const key = songTitleKey(trackName);
      return (
        Boolean(key) &&
        titles.some(
          (title) =>
            key === title ||
            (Math.min(key.length, title.length) >= 6 &&
              (key.includes(title) || title.includes(key))),
        )
      );
    };
    const ordered = (
      exact ? recent : recent.filter((song) => matches(song.trackName))
    ).slice(0, SONG_PREVIEW_MAX_CHECKS);
    if (!ordered.length) {
      return { suggestions: [], failureReason: 'AUDIO_NOT_FOUND' };
    }
    let failure = 'SONG_PART_NOT_FOUND';
    for (const song of ordered) {
      const clipTitle = `${song.trackName} — ${song.artistName}`;
      let clip: Buffer;
      let startSeconds = 0;
      try {
        const preview = await this.trimmer!.toMp3(
          await this.songPreviews!.fetchPreviewBytes(song.previewUrl),
        );
        const cut = await cutSongOpening(
          { trimmer: this.trimmer!, audioCheck: this.audioCheck },
          {
            source: preview,
            seconds,
            clipTitle,
            songTitle: song.trackName,
            artist: song.artistName,
            avoidSungTitles: intent.avoidSungTitles,
            jobId: input.check?.jobId,
            reservationScope: `${input.check?.candidateId ?? 'cand'}:${requirement.slotKey}`,
            sourceKey: song.previewUrl,
          },
        );
        if (cut.status !== 'cut') {
          failure = cut.failureReason;
          continue;
        }
        clip = cut.clip;
        startSeconds = cut.startSeconds;
      } catch (error) {
        this.logger.warn(
          `song opening unusable (${clipTitle}): ${error instanceof Error ? error.message : String(error)}`,
        );
        continue;
      }
      const ingested = await this.audioIngestion!.ingestBytes(clip);
      if (ingested.status !== 'resolved') continue;
      const next = replaceMediaSlotAsset(
        { mediaPlan: plan, mediaReviewRevision: revision },
        {
          requirement,
          expectedMediaReviewRevision: revision,
          asset: ingested.asset,
          provenance: {
            ...ingested.provenance,
            acquisition: 'retrieve',
            provider: ITUNES_SONG_PREVIEW_PROVIDER,
            sourceUrl: song.trackViewUrl,
            licenceNote: `${ITUNES_PREVIEW_LICENCE_NOTE} · ${clipTitle} · ${startSeconds ? `from ${startSeconds}s, ` : 'opening '}${seconds}s`,
          },
          rights: ingested.rights,
        },
      );
      return {
        suggestions: [],
        failureReason: '',
        attached: {
          mediaPlan: next.mediaPlan,
          mediaReviewRevision: next.mediaReviewRevision,
          assetUrl: ingested.asset.url,
        },
      };
    }
    return { suggestions: [], failureReason: failure };
  }

  /**
   * The song as YouTube lists it, official channels first. Metadata only:
   * this host cannot fetch the sound, so the choice waits for the fetch tool.
   */
  private async youtubeOffer(
    input: MediaEnrichmentInput,
    intent: NonNullable<ReturnType<typeof audioIntentOf>>,
  ): Promise<{
    suggestions: CandidateMediaSuggestion[];
    failureReason: string;
    pendingFetch?: CandidateMediaPendingFetch;
  } | null> {
    if (!this.youtube) return null;
    // «الأماكن - محمد عبده»: the Arabic title and singer find the original.
    const subject = intent.subjectAr || intent.subject;
    const [, ...artist] = subject.split(/\s+[-–—]\s+/);
    const artists = [
      ...artist,
      ...intent.subject.split(/\s+[-–—]\s+/).slice(1),
      ...(intent.songTrack ? [intent.songTrack.artistName] : []),
    ];
    let videos: Awaited<ReturnType<YoutubeSongSearchProvider['search']>>;
    try {
      videos = await this.youtube.search(
        subject.replace(/\s+[-–—]\s+/g, ' '),
        YOUTUBE_SUGGESTION_LIMIT + 3,
      );
    } catch (error) {
      this.logger.warn(
        `youtube search failed (${subject}): ${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    }
    const suggestions = rankYoutubeVideos(videos, artists)
      .slice(0, YOUTUBE_SUGGESTION_LIMIT)
      .map((video) => ({
        provider: YOUTUBE_AUDIO_PROVIDER,
        title: [video.title, video.channel].filter(Boolean).join(' · '),
        downloadUrl: youtubeWatchUrl(video.id),
        pageUrl: youtubeWatchUrl(video.id),
        width: 0,
        height: 0,
        licenceNote: YOUTUBE_LICENCE_NOTE,
        mediaType: 'audio' as const,
        ...(video.seconds ? { durationSeconds: video.seconds } : {}),
      }));
    if (!suggestions.length) return null;
    // Only a clip that is the song's opening can be cut without a person's
    // second; a sung part inside the song still waits for one.
    const lead = intent.openingClipSeconds
      ? clearYoutubeLead(
          videos,
          [subject, intent.subject].map((name) => name.split(/\s+[-–—]\s+/)[0]),
          artists,
        )
      : null;
    const chosen = lead
      ? suggestions.find(
          ({ downloadUrl }) => downloadUrl === youtubeWatchUrl(lead.id),
        )
      : undefined;
    const heard = await this.listenToResults(
      input,
      intent,
      chosen ? [chosen] : suggestions,
    );
    if (heard.pendingFetch) {
      return {
        suggestions,
        failureReason: MEDIA_AWAITING_LOCAL_FETCH,
        pendingFetch: heard.pendingFetch,
      };
    }
    // A lead is read from its title and channel; an ear that says it is not
    // the original outranks both.
    if (!chosen || heard.notOriginal)
      return { suggestions, failureReason: 'AUDIO_PICK_REQUIRED' };
    // Exactly what the owner's own pick writes (`requestFetch`). The list
    // stays on the slot, so the card still lets them change it.
    return {
      suggestions,
      failureReason: MEDIA_AWAITING_LOCAL_FETCH,
      pendingFetch: {
        provider: chosen.provider,
        downloadUrl: chosen.downloadUrl,
        title: chosen.title,
        chosenBy: ENGINE_CLEAR_LEAD,
        chosenAt: new Date().toISOString(),
      },
    };
  }

  /**
   * The model listens to the results by link and names the recording, the
   * start and the length. What it writes is what a reviewer's own pick writes,
   * so the clip comes the same way; whatever goes wrong leaves the results to
   * the reviewer. A second look does not pay for a second listen.
   */
  private async listenToResults(
    input: MediaEnrichmentInput,
    intent: NonNullable<ReturnType<typeof audioIntentOf>>,
    results: readonly CandidateMediaSuggestion[],
  ): Promise<{
    pendingFetch?: CandidateMediaPendingFetch;
    notOriginal?: boolean;
  }> {
    if (!input.check || input.retryAfter || !this.youtubeListen?.isAvailable())
      return {};
    let heard: YoutubeListenResult;
    try {
      heard = await this.youtubeListen.listen({
        jobId: input.check.jobId,
        reservationKey: `${input.check.candidateId}:${intent.slotKey}`,
        recordings: results,
        brief: listenBriefOf(intent),
        avoidTitles: intent.avoidSungTitles,
      });
    } catch (error) {
      this.logger.warn(
        `youtube listening failed (${intent.subject}): ${error instanceof Error ? error.message : String(error)}`,
      );
      return {};
    }
    if (heard.status === 'not-original') return { notOriginal: true };
    if (heard.status !== 'chosen') return {};
    const { downloadUrl, startSeconds, durationSeconds } = heard;
    const chosen = results.find((result) => result.downloadUrl === downloadUrl);
    if (!chosen) return {};
    return {
      pendingFetch: {
        provider: chosen.provider,
        downloadUrl,
        title: chosen.title,
        startSeconds,
        durationSeconds,
        chosenBy: ENGINE_LISTEN,
        chosenAt: new Date().toISOString(),
      },
    };
  }

  /** An Ogg clip as MP3, or null where it cannot be converted here. */
  private async oggAsMp3(bytes: Buffer): Promise<Buffer | null> {
    if (!this.trimmer?.isAvailable()) return null;
    try {
      return await this.trimmer.toMp3(bytes);
    } catch (error) {
      this.logger.warn(
        `ogg clip not converted: ${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    }
  }

  /**
   * A game sound as YouTube lists it, searched from the cue and the game, not
   * from the answer's name alone. Metadata only, like a song: this host cannot
   * fetch the sound, so the clip waits for the reviewer's pick.
   */
  private async gameSoundSuggestions(
    intent: NonNullable<ReturnType<typeof audioIntentOf>>,
  ): Promise<CandidateMediaSuggestion[]> {
    if (!this.youtube) return [];
    const query = gameSoundYoutubeQuery(intent);
    let videos: Awaited<ReturnType<YoutubeSongSearchProvider['search']>>;
    try {
      videos = await this.youtube.search(query, YOUTUBE_SUGGESTION_LIMIT + 3);
    } catch (error) {
      this.logger.warn(
        `youtube search failed (${query}): ${error instanceof Error ? error.message : String(error)}`,
      );
      return [];
    }
    const ranked = rankYoutubeVideos(
      videos,
      intent.gameTitle ? [intent.gameTitle] : [],
      { minSeconds: GAME_SOUND_MIN_VIDEO_SECONDS },
    );
    return (isVoiceClipIntent(intent) ? rankVoiceVideos(ranked) : ranked)
      .slice(0, YOUTUBE_SUGGESTION_LIMIT)
      .map((video) => ({
        provider: YOUTUBE_AUDIO_PROVIDER,
        title: [video.title, video.channel].filter(Boolean).join(' · '),
        downloadUrl: youtubeWatchUrl(video.id),
        pageUrl: youtubeWatchUrl(video.id),
        width: 0,
        height: 0,
        licenceNote: YOUTUBE_LICENCE_NOTE,
        mediaType: 'audio' as const,
        ...(video.seconds ? { durationSeconds: video.seconds } : {}),
      }));
  }

  private async fandomSearch(
    intent: CandidateMediaIntent,
    fandomWiki: string,
    title: string,
  ): Promise<DiscoveredMedia[]> {
    if (!this.fandom) return [];
    try {
      return await this.fandom.searchOnWiki(fandomWiki, intent.subject, {
        limit: WEB_SUGGESTION_LIMIT,
        title,
      });
    } catch {
      return [];
    }
  }

  /**
   * Last resort: whatever a general web search shows. A failure is simply no
   * suggestions. Since 2026-11-28 a result a model found clear of the answer
   * may be attached as the engine's best guess.
   */
  private async webSearch(
    intent: CandidateMediaIntent,
    reach = 1,
  ): Promise<DiscoveredMedia[]> {
    // A web result states no licence, so a place's photo never comes from it.
    if (intent.placePhoto || !this.discovery.hasFallback()) return [];
    try {
      const basePhrase = intent.pictureSubject
        ? inGamePhrase(
            intent.webPhrase ?? intent.subject,
            intent.pictureSubject.title,
          )
        : intent.subject;
      const subject =
        intent.pictureSubject?.realm === 'in-anime' &&
        !/\banime\b/i.test(basePhrase)
          ? `${basePhrase} anime`
          : basePhrase;
      const result = await this.discovery.discover({
        subject,
        kind: intent.kind,
        tier: 'fallback',
        // Fetch extra candidates for `in-anime` because `wikia.nocookie.net`
        // results (very common in anime searches) are filtered out before
        // slicing to `WEB_SUGGESTION_LIMIT`.
        limit:
          intent.pictureSubject?.realm === 'in-anime'
            ? WEB_SUGGESTION_LIMIT * 2 * reach
            : WEB_SUGGESTION_LIMIT * reach,
        ...(intent.photographOnly
          ? { minShortSide: PHOTO_DISCOVERY_MIN_SHORT_SIDE }
          : {}),
      });
      // A real-photo family tries stock and shop pages last (animals prod-1:
      // Unsplash, Pexels, BBC Earth, a canvas-print shop and a pet store).
      return intent.photographOnly
        ? rankPhotoSources(result.candidates)
        : result.candidates;
    } catch (error) {
      // "Nothing found" and "the search refused us" end the same way for the
      // candidate; only the log can tell them apart.
      this.logger.warn({
        event: 'engine_media_web_search_failed',
        subject: intent.subject,
        failure: (error instanceof Error ? error.message : String(error))
          .replace(/\s+/g, ' ')
          .slice(0, 200),
      });
      return [];
    }
  }
}

/**
 * The search phrase for a subject inside a game: the subject as authored, with
 * the game's name added when the author left it out — "Pave Low" alone finds
 * the real helicopter. The prompt asks for "<in-game name>, <game>", so this
 * is usually the phrase unchanged.
 */
export function inGamePhrase(subject: string, title: string): string {
  const named = new Set(subjectTokens(subject));
  const wanted = subjectTokens(title);
  return wanted.length > 0 && !wanted.every((token) => named.has(token))
    ? `${subject} ${title}`
    : subject;
}

const toSuggestion = (media: DiscoveredMedia): CandidateMediaSuggestion => ({
  provider: media.provider,
  title: media.title,
  downloadUrl: media.downloadUrl,
  pageUrl: media.pageUrl,
  width: media.width,
  height: media.height,
  licenceNote: licenceNoteOf(media),
  ...(media.previewUrl ? { previewUrl: media.previewUrl } : {}),
});
