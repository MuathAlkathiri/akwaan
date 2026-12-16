import { createHash, randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import sharp from 'sharp';
import {
  ImageInspectionError,
  inspectImageBytes,
} from '../../../infrastructure/media/image-bytes.inspector';
import { AuthenticatedUser } from '../../auth/auth.types';
import { BOMB_IMAGE_KINDS } from '../domain/candidate-media-intent';
import { DiscoveredMedia, licenceNoteOf } from '../domain/media-discovery';
import type {
  CandidateMediaRights,
  MediaVisualCheck,
} from '../domain/candidate-media-plan';
import {
  ApprovedPicture,
  approvedRowOf,
  EngineMediaLibraryApproval,
  LibraryPictureContext,
  LibrarySkipReason,
  pictureFits,
  refusalOf,
} from '../domain/library-growth';
import { libraryKey, namedEntryKeys } from '../domain/library-key';
import { FACE_SUBJECTS } from '../domain/football/player-faces';
import {
  compatibleVehicleViews,
  EngineMediaLibraryProvenance,
  EngineMediaLibraryVehicle,
  rankVehiclePhotoEntries,
  VEHICLE_PHOTO_KIND,
  VEHICLE_PHOTO_MAX_LONG_SIDE,
  VEHICLE_PHOTO_MAX_SINGLE_RAW_BYTES,
  vehiclePhotoEntryName,
  VehiclePhotoMatchQuery,
  VehiclePhotoHostSummary,
  VehiclePhotoView,
  VehiclePhotoVisiblePart,
} from '../domain/vehicle-photo';
import {
  extractVehiclePhotoZip,
  VehiclePhotoZipError,
} from '../domain/vehicle-photo-zip';
import {
  ENGINE_IMAGE_MAX_BYTES,
  EngineImageIngestionService,
} from '../infrastructure/engine-image-ingestion.service';
import { MediaDiscoveryService } from './media-discovery.service';
import { MediaVisualCheckService } from './media-visual-check.service';
import { EngineCandidateDocument } from '../schemas/engine-candidate.schema';
import { EngineJobDocument } from '../schemas/engine-job.schema';
import { EngineMediaLibraryDocument } from '../schemas/engine-media-library.schema';

export { libraryKey, namedEntryKeys };
export const MEDIA_LIBRARY_PROVIDER = 'media-library';
export const VEHICLE_PHOTO_IMPORT_PROVIDER = 'owner-import';
export const VEHICLE_PHOTO_IMPORT_CONCURRENCY = 3;
export const VEHICLE_PHOTO_IMPORT_TIMEOUT_MS = 180_000;

export interface MediaLibraryEntryView {
  id: string;
  name: string;
  nameAr: string | null;
  aliases: string[];
  kind: string;
  asset: EngineMediaLibraryDocument['asset'];
  vehicle?: EngineMediaLibraryVehicle;
  provenance?: EngineMediaLibraryProvenance;
  /** Set on a picture saved from an approved question; absent on an upload. */
  approval?: EngineMediaLibraryApproval;
  rights?: CandidateMediaRights;
  visualCheck?: MediaVisualCheck;
  /** Questions showing this picture; only on `list`. */
  uses?: number;
  createdByEmail: string;
  createdAt: string | null;
}

/** Who is asking for a subject's picture, and for what. */
export interface LibraryPictureRequest {
  scopeKey: string;
  mechanicKey: string;
  context: LibraryPictureContext;
  /** The asking question: its own earlier picture is not a use. */
  candidateId?: string;
}

/** One question showing a library picture. */
interface PictureUse {
  url: string;
  scopeKey: string;
  mechanicKey: string;
}

/** The whole library is listed at once; the panel filters it on the page. */
const LIST_LIMIT = 5_000;
/** An Admin's faces: a found action photo is not one a lineup can be drawn with. */
const OWNER_FACES = { kind: 'person', approval: { $exists: false } } as const;

export interface VehiclePhotoImportSummary {
  imported: number;
  duplicates: number;
  rejected: Array<{ file: string; reason: string }>;
  tagged: Array<{
    file: string;
    identityKey: string;
    view: VehiclePhotoView;
    visibleParts: string[];
  }>;
}

/** One picture a provider offers for a subject, for a person to choose from. */
export interface MediaLibrarySuggestion {
  provider: string;
  title: string;
  /** What `adoptSuggestion` is given back. */
  downloadUrl: string;
  /** The provider's own page, for a reviewer to open before choosing. */
  pageUrl: string;
  width: number;
  height: number;
  /** The licence as the provider states it, never normalised. */
  licenceNote: string;
  previewUrl?: string;
}

/** How many pictures a reviewer is offered for one subject. */
export const LIBRARY_SUGGESTION_LIMIT = 6;

/**
 * The keys of a car photo: its identity, and its make and model with and
 * without the generation. A photo the tagger did not accept answers only to
 * its own entry name.
 */
export function vehiclePhotoKeys(
  entryName: string,
  vehicle:
    | {
        tagStatus?: string | null;
        identityKey?: string | null;
        make?: string | null;
        model?: string | null;
        generation?: string | null;
      }
    | null
    | undefined,
): string[] {
  if (vehicle?.tagStatus !== 'tagged') return [entryName];
  return [
    ...new Set(
      [
        vehicle.identityKey ?? '',
        libraryKey(`${vehicle.make ?? ''} ${vehicle.model ?? ''}`),
        ...(vehicle.generation
          ? [
              libraryKey(
                `${vehicle.make ?? ''} ${vehicle.model ?? ''} ${vehicle.generation}`,
              ),
            ]
          : []),
      ].filter(Boolean),
    ),
  ];
}

/**
 * The keys a stored row should carry under the current `libraryKey` rule.
 * Keys are written once, at upload, and `find`/`refuseClash` read the stored
 * keys, never the names — so when the rule changes, rows written under the
 * old one are re-keyed with this (`npm run migrate:media-library-keys`).
 */
export function storedEntryKeys(row: {
  kind: string;
  name: string;
  nameAr?: string | null;
  aliases?: readonly string[] | null;
  vehicle?: Parameters<typeof vehiclePhotoKeys>[1];
  approval?: { subject?: string } | null;
}): string[] {
  return row.kind === VEHICLE_PHOTO_KIND
    ? vehiclePhotoKeys(row.name, row.vehicle)
    : namedEntryKeys(
        row.approval?.subject ?? row.name,
        row.nameAr,
        row.aliases,
      );
}

const STORAGE_FAILURES = new Set([
  'STORAGE_NOT_DURABLE',
  'STORAGE_LOCAL_WRITE_FAILED',
  'STORAGE_MIRROR_WRITE_FAILED',
]);

/**
 * The Admin's own pictures, by subject (see the schema for why it exists).
 *
 * Bytes go through the same verified, content-addressed ingestion as every
 * other engine image, so a library picture is stored exactly like one found
 * or uploaded on a candidate — and can be attached to a candidate as it is.
 */
@Injectable()
export class MediaLibraryService {
  /** Overridable in unit tests to bound bulk-import execution deterministically. */
  vehicleImportTimeoutMs = VEHICLE_PHOTO_IMPORT_TIMEOUT_MS;

  constructor(
    @InjectModel(EngineMediaLibraryDocument.name)
    private readonly entries: Model<EngineMediaLibraryDocument>,
    private readonly ingestion: EngineImageIngestionService,
    /**
     * Optional on purpose: with no provider switched on the library still
     * takes uploads, which is what it did before suggestions existed.
     */
    @Optional() private readonly discovery?: MediaDiscoveryService,
    @Optional()
    @Inject(MediaVisualCheckService)
    private readonly visualCheck?: MediaVisualCheckService,
    /** Read for where each picture is already shown. */
    @Optional()
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates?: Model<EngineCandidateDocument>,
    @Optional()
    @InjectModel(EngineJobDocument.name)
    private readonly jobs?: Model<EngineJobDocument>,
  ) {}

  private readonly logger = new Logger(MediaLibraryService.name);

  /** One save at a time, so two publishes cannot both be a subject's third. */
  private saving: Promise<unknown> = Promise.resolve();

  async list(): Promise<MediaLibraryEntryView[]> {
    const rows = await this.entries
      .find()
      .sort({ kind: 1, name: 1 })
      .limit(LIST_LIMIT)
      .lean()
      .exec();
    const views = rows.map((row) => this.view(row));
    const counted = views.filter((view) => view.kind !== VEHICLE_PHOTO_KIND);
    const uses = await this.usesOf(counted.map((view) => view.asset.url));
    if (!uses) return views;
    const byUrl = new Map<string, number>();
    for (const use of uses) byUrl.set(use.url, (byUrl.get(use.url) ?? 0) + 1);
    for (const view of counted) view.uses = byUrl.get(view.asset.url) ?? 0;
    return views;
  }

  /**
   * Where these pictures are already shown: every question holding one that
   * was not rejected. Null when it cannot be read.
   */
  private async usesOf(
    urls: readonly string[],
    exceptCandidateId?: string,
  ): Promise<PictureUse[] | null> {
    if (!this.candidates || !this.jobs) return null;
    if (urls.length === 0) return [];
    const wanted = new Set(urls);
    try {
      const rows = await this.candidates
        .find({
          'mediaPlan.asset.url': { $in: [...wanted] },
          reviewStatus: { $ne: 'rejected' },
          status: { $nin: ['screened_reject', 'generation_failed'] },
          ...(exceptCandidateId
            ? { candidateId: { $ne: exceptCandidateId } }
            : {}),
        })
        .select({ jobId: 1, 'mediaPlan.asset.url': 1 })
        .lean()
        .exec();
      const jobIds = [...new Set(rows.map((row) => row.jobId))].filter((id) =>
        isValidObjectId(id),
      );
      const jobs = await this.jobs
        .find({ _id: { $in: jobIds } })
        .select({ scopeKey: 1, mechanicKey: 1 })
        .lean()
        .exec();
      const targets = new Map(jobs.map((job) => [String(job._id), job]));
      return rows.flatMap((row) => {
        const shown = new Set(
          (row.mediaPlan ?? [])
            .map((slot) => (slot as { asset?: { url?: string } }).asset?.url)
            .filter((url): url is string => Boolean(url && wanted.has(url))),
        );
        const target = targets.get(row.jobId);
        return [...shown].map((url) => ({
          url,
          scopeKey: target?.scopeKey ?? '',
          mechanicKey: target?.mechanicKey ?? '',
        }));
      });
    } catch (error) {
      this.logger.warn({
        event: 'engine_media_library_uses_unreadable',
        reason: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  }

  /**
   * Keeps the picture of a published question, unless the library holds it or
   * has enough of its subject. Safe to repeat. Throws only on a database
   * failure, which the caller logs: it never undoes a publish.
   */
  saveApproved(
    picture: ApprovedPicture,
    actor: { id: string; email: string },
  ): Promise<{ saved: true } | { saved: false; reason: LibrarySkipReason }> {
    const save = async () => {
      const rows = await this.entries
        .find({
          $or: [
            { 'asset.sha256': picture.asset.sha256 },
            { kind: picture.kind, keys: { $in: picture.keys } },
          ],
        })
        .lean()
        .exec();
      const refused = refusalOf(picture, rows);
      if (refused) return { saved: false as const, reason: refused };
      try {
        await this.entries.create(approvedRowOf(picture, actor));
      } catch (error) {
        if ((error as { code?: number })?.code !== 11000) throw error;
        return { saved: false as const, reason: 'ALREADY_IN_LIBRARY' as const };
      }
      return { saved: true as const };
    };
    const turn = this.saving.then(save, save);
    this.saving = turn.catch(() => undefined);
    return turn;
  }

  /**
   * Every face the library holds, by library key.
   *
   * One read for a whole badge. The composer asks eleven times and the map
   * answers from memory, instead of eleven queries for one picture.
   */
  async heldFaceUrls(): Promise<ReadonlyMap<string, string>> {
    const rows = await this.entries
      .find(OWNER_FACES)
      .select({ keys: 1, asset: 1 })
      .lean()
      .exec();
    const held = new Map<string, string>();
    for (const row of rows) {
      const url = row.asset?.url;
      if (!url) continue;
      for (const key of row.keys ?? []) {
        if (!held.has(key)) held.set(key, url);
      }
    }
    return held;
  }

  /**
   * The faces a drawing may need, and which of them the library holds.
   *
   * A lineup badge is all eleven or none, so the useful answer is not "how
   * many pictures do we have" but "which eleven are complete". `onALineup`
   * subjects come first for that reason: one gap blocks a whole badge, and
   * thirty-three faces finish every lineup we hold.
   *
   * Faces live under kind `person`, the same row «مين هذا اللاعب؟» reads — a
   * face is not a second kind of picture.
   */
  async playerFaces(): Promise<{
    total: number;
    withFace: number;
    players: {
      /** Display only, and null when unknown. The key is built from `ar`. */
      latin: string | null;
      /** The Arabic name: shown to the reviewer, and posted back as `name`. */
      ar: string;
      teams: readonly string[];
      neededFor: readonly string[];
      onALineup: boolean;
      hasFace: boolean;
      assetUrl: string | null;
    }[];
  }> {
    const rows = await this.entries
      .find(OWNER_FACES)
      .select({ keys: 1, asset: 1 })
      .lean()
      .exec();
    const held = new Map<string, string>();
    for (const row of rows) {
      for (const key of row.keys ?? []) {
        if (!held.has(key)) held.set(key, row.asset?.url ?? '');
      }
    }
    const players = FACE_SUBJECTS.map((subject) => {
      const assetUrl = held.get(subject.key) ?? null;
      return {
        // Two different things, and they were one field until a reviewer's
        // Latin line turned out to be unreachable: `ar` is the name the
        // picture draws and the key is built from — post this back — and
        // `latin` is the squad record's spelling, for reading down the list.
        latin: subject.latin,
        ar: subject.name,
        teams: subject.teams,
        neededFor: subject.neededFor,
        onALineup: subject.onALineup,
        hasFace: Boolean(assetUrl),
        assetUrl: assetUrl || null,
      };
    });
    return {
      total: players.length,
      withFace: players.filter((player) => player.hasFace).length,
      players,
    };
  }

  /**
   * The licensed providers' pictures of one subject, for a person to choose.
   *
   * The same Commons and Wikidata search that fills a القنبلة slot, pointed at
   * the library instead — so thirty-three faces need thirty-three choices
   * rather than thirty-three hunts, and each arrives with its licence written
   * down. Nothing is downloaded or stored here: a suggestion is a list entry
   * until `adoptSuggestion` is called with it.
   *
   * The name posted is the Arabic one, because that is what the panel holds
   * and what the key is built from. The phrase searched is the squad record's
   * Latin spelling where we know it: Commons files «Luka Modrić», not
   * «لوكا مودريتش», and an Arabic phrase there returns nothing at all.
   */
  async suggestions(
    name: string,
    kind = 'person',
  ): Promise<{
    phrase: string;
    available: boolean;
    suggestions: MediaLibrarySuggestion[];
  }> {
    const asked = name.trim();
    if (!asked || !libraryKey(asked)) {
      throw new BadRequestException({
        code: 'MEDIA_LIBRARY_NAME_REQUIRED',
        message: 'A subject name is required',
      });
    }
    if (!(BOMB_IMAGE_KINDS as readonly string[]).includes(kind)) {
      throw new BadRequestException({
        code: 'MEDIA_LIBRARY_KIND_INVALID',
        message: `kind must be one of ${BOMB_IMAGE_KINDS.join(', ')}`,
      });
    }
    const known = FACE_SUBJECTS.find(
      (subject) => subject.key === libraryKey(asked),
    );
    const phrase = known?.latin ?? asked;
    if (!this.discovery?.isAvailable()) {
      return { phrase, available: false, suggestions: [] };
    }
    const result = await this.discovery.discover({
      subject: phrase,
      // A nickname is not a person to a picture archive. «Piazza» returns six
      // Italian squares and «Félix» returns a Portuguese forward, a map of
      // where the name is common, and a nineteenth-century photographer — and
      // phrases are searched in order until the limit fills, so the bare name
      // alone never reaches a second phrase (owner, 2026-12-01). The word that
      // makes the name a player goes first; the bare name still runs after it,
      // and fills what is left for a name that needed no help.
      ...(known?.latin && kind === 'person'
        ? { leadPhrases: [`${known.latin} footballer`] }
        : {}),
      // The Arabic name is worth a phrase of its own only when it is not the
      // one already searched: Commons holds some Arabic-titled files.
      alternatives: phrase === asked ? [] : [asked],
      kind,
      limit: LIBRARY_SUGGESTION_LIMIT,
    });
    return {
      phrase,
      available: true,
      suggestions: result.candidates.map((media) => this.suggestion(media)),
    };
  }

  private suggestion(media: DiscoveredMedia): MediaLibrarySuggestion {
    return {
      provider: media.provider,
      title: media.title,
      downloadUrl: media.downloadUrl,
      pageUrl: media.pageUrl,
      width: media.width,
      height: media.height,
      licenceNote: licenceNoteOf(media),
      ...(media.previewUrl ? { previewUrl: media.previewUrl } : {}),
    };
  }

  /**
   * Stores a picture a reviewer chose from `suggestions`.
   *
   * The bytes travel the same guarded, content-addressed path as a found
   * candidate image — a provider URL cannot reach a private or loopback
   * address, every redirect is re-validated, and the stored asset keeps the
   * acquisition and the licence the provider stated. So a library entry made
   * this way is indistinguishable from one made by hand except in one respect
   * that matters: where it came from is on the record.
   */
  async adoptSuggestion(
    input: {
      name?: string;
      nameAr?: string;
      aliases?: string;
      kind?: string;
      url?: string;
      provider?: string;
      licenceNote?: string;
    },
    actor: AuthenticatedUser,
  ): Promise<MediaLibraryEntryView> {
    const url = input.url?.trim() ?? '';
    if (!/^https:\/\//i.test(url)) {
      throw new BadRequestException({
        code: 'MEDIA_LIBRARY_URL_REQUIRED',
        message: 'An https image URL is required',
      });
    }
    const { name, nameAr, aliases, keys, kind } = this.names(input);
    await this.refuseClash(kind, keys);

    const ingested = await this.ingestion.ingestRemote({
      url,
      provenance: {
        provider: input.provider?.trim() || MEDIA_LIBRARY_PROVIDER,
        ...(input.licenceNote?.trim()
          ? { licenceNote: input.licenceNote.trim() }
          : {}),
      },
    });
    if (ingested.status !== 'resolved') {
      const body = { code: ingested.failureReason, message: ingested.detail };
      if (STORAGE_FAILURES.has(ingested.failureReason)) {
        throw new ServiceUnavailableException(body);
      }
      throw new UnprocessableEntityException(body);
    }

    const created = await this.entries.create({
      name,
      nameAr,
      aliases,
      kind,
      keys,
      asset: ingested.asset,
      createdBy: actor.id,
      createdByEmail: actor.email,
    });
    return this.view(created.toObject());
  }

  /** The names an entry answers to, validated once for both ways in. */
  private names(input: {
    name?: string;
    nameAr?: string;
    aliases?: string;
    kind?: string;
  }): {
    name: string;
    nameAr: string | null;
    aliases: string[];
    keys: string[];
    kind: string;
  } {
    const name = input.name?.trim() ?? '';
    const kind = input.kind?.trim() || 'club-or-brand-mark';
    if (!name || !libraryKey(name)) {
      throw new BadRequestException({
        code: 'MEDIA_LIBRARY_NAME_REQUIRED',
        message: 'A subject name is required',
      });
    }
    if (!(BOMB_IMAGE_KINDS as readonly string[]).includes(kind)) {
      throw new BadRequestException({
        code: 'MEDIA_LIBRARY_KIND_INVALID',
        message: `kind must be one of ${BOMB_IMAGE_KINDS.join(', ')}`,
      });
    }
    const nameAr = input.nameAr?.trim() || null;
    const aliases = (input.aliases ?? '')
      .split(/[,\n،]/)
      .map((alias) => alias.trim())
      .filter(Boolean)
      .slice(0, 20);
    return {
      name,
      nameAr,
      aliases,
      keys: namedEntryKeys(name, nameAr, aliases),
      kind,
    };
  }

  /**
   * One subject, one picture per kind.
   *
   * A second entry under a name another already answers to would make which
   * of them is used a matter of luck. A picture saved from an approval does not
   * stand in the way: the Admin's own upload is asked for first.
   */
  private async refuseClash(kind: string, keys: string[]): Promise<void> {
    const clash = await this.entries
      .findOne({ kind, keys: { $in: keys }, approval: { $exists: false } })
      .lean()
      .exec();
    if (clash) {
      throw new ConflictException({
        code: 'MEDIA_LIBRARY_SUBJECT_EXISTS',
        message: `"${clash.name}" is already in the library for this kind; delete it first to replace its picture`,
      });
    }
  }

  async add(
    input: { name?: string; nameAr?: string; aliases?: string; kind?: string },
    file: { buffer?: Buffer } | undefined,
    actor: AuthenticatedUser,
  ): Promise<MediaLibraryEntryView> {
    const { name, nameAr, aliases, keys, kind } = this.names(input);
    if (!file?.buffer?.length) {
      throw new BadRequestException({
        code: 'MEDIA_ASSET_REQUIRED',
        message: 'An image file is required',
      });
    }
    await this.refuseClash(kind, keys);

    const ingested = await this.ingestion.ingestBytes({
      bytes: file.buffer,
      acquisition: 'upload',
      provenance: { provider: MEDIA_LIBRARY_PROVIDER },
    });
    if (ingested.status !== 'resolved') {
      const body = { code: ingested.failureReason, message: ingested.detail };
      if (STORAGE_FAILURES.has(ingested.failureReason)) {
        throw new ServiceUnavailableException(body);
      }
      throw new UnprocessableEntityException(body);
    }

    const created = await this.entries.create({
      name,
      nameAr,
      aliases,
      kind,
      keys,
      asset: ingested.asset,
      createdBy: actor.id,
      createdByEmail: actor.email,
    });
    return this.view(created.toObject());
  }

  /**
   * Bulk-imports a ZIP of car photos into the `vehicle-photo` library kind,
   * downscaling oversized images, deduplicating by SHA-256, and automatically
   * tagging each photo via vision under a dedicated `EngineBudgetService` scope.
   *
   * Rejected photos are persisted with `tagStatus: 'rejected'` and `tagReason`
   * so admins can inspect and delete them in the UI, and so re-uploading the
   * same ZIP skips them as duplicates without spending vision budget again.
   */
  async importVehiclePhotosZip(
    file: { buffer?: Buffer; originalname?: string } | undefined,
    actor: AuthenticatedUser,
  ): Promise<VehiclePhotoImportSummary> {
    if (!file?.buffer?.length) {
      throw new BadRequestException({
        code: 'VEHICLE_ZIP_REQUIRED',
        message: 'A ZIP file containing car photos is required',
      });
    }
    if (!this.visualCheck || !this.visualCheck.isAvailable()) {
      throw new ServiceUnavailableException({
        code: 'VEHICLE_PHOTO_TAGGING_UNAVAILABLE',
        message: 'Vision photo tagging is disabled or unavailable',
      });
    }

    let extracted: ReturnType<typeof extractVehiclePhotoZip>;
    try {
      extracted = extractVehiclePhotoZip(file.buffer);
    } catch (error) {
      if (error instanceof VehiclePhotoZipError) {
        throw new BadRequestException({
          code: error.code,
          message: error.message,
        });
      }
      throw error;
    }

    const importJobId = `media-library-import:${randomUUID()}`;
    const deadline = Date.now() + this.vehicleImportTimeoutMs;

    let imported = 0;
    let duplicates = 0;
    const rejected: Array<{ file: string; reason: string }> = [
      ...extracted.skipped,
    ];
    const tagged: VehiclePhotoImportSummary['tagged'] = [];
    const seenSha256 = new Set<string>();
    let budgetExhausted = false;
    let nextIndex = 0;

    const processOne = async (idx: number): Promise<void> => {
      const item = extracted.images[idx];
      if (budgetExhausted) {
        rejected.push({ file: item.filename, reason: 'Budget cap exceeded' });
        return;
      }
      if (Date.now() >= deadline) {
        rejected.push({
          file: item.filename,
          reason: 'Import time limit reached',
        });
        return;
      }

      let inspected: ReturnType<typeof inspectImageBytes>;
      try {
        inspected = inspectImageBytes(item.bytes, {
          maxBytes: VEHICLE_PHOTO_MAX_SINGLE_RAW_BYTES,
        });
      } catch (error) {
        rejected.push({
          file: item.filename,
          reason:
            error instanceof ImageInspectionError
              ? error.message
              : 'Invalid image file',
        });
        return;
      }

      let preparedBytes = item.bytes;
      let preparedMimetype: string = inspected.mimetype;
      if (
        Math.max(inspected.width, inspected.height) >
          VEHICLE_PHOTO_MAX_LONG_SIDE ||
        item.bytes.length > ENGINE_IMAGE_MAX_BYTES
      ) {
        try {
          preparedBytes = await sharp(item.bytes)
            .rotate()
            .resize({
              width: VEHICLE_PHOTO_MAX_LONG_SIDE,
              height: VEHICLE_PHOTO_MAX_LONG_SIDE,
              fit: 'inside',
              withoutEnlargement: true,
            })
            .jpeg({ quality: 90 })
            .toBuffer();
          preparedMimetype = 'image/jpeg';
        } catch {
          rejected.push({
            file: item.filename,
            reason: 'Failed to downscale image',
          });
          return;
        }
      }

      const sha256 = createHash('sha256').update(preparedBytes).digest('hex');
      if (seenSha256.has(sha256)) {
        duplicates += 1;
        return;
      }
      seenSha256.add(sha256);

      const entryName = vehiclePhotoEntryName(sha256);
      const existing = await this.entries
        .findOne({
          kind: VEHICLE_PHOTO_KIND,
          $or: [{ name: entryName }, { 'asset.sha256': sha256 }],
        })
        .lean()
        .exec();
      if (existing) {
        // A photo the tagger rejected earlier is tagged again on re-import, so
        // improved tagging rules apply without deleting rows by hand first.
        const wasRejected =
          (existing as { vehicle?: { tagStatus?: string } }).vehicle
            ?.tagStatus === 'rejected';
        if (!wasRejected) {
          duplicates += 1;
          return;
        }
        await this.entries.deleteOne({ _id: existing._id }).exec();
      }

      const ingested = await this.ingestion.ingestBytes({
        bytes: preparedBytes,
        acquisition: 'upload',
        provenance: { provider: VEHICLE_PHOTO_IMPORT_PROVIDER },
      });
      if (ingested.status !== 'resolved') {
        rejected.push({
          file: item.filename,
          reason: ingested.detail || ingested.failureReason,
        });
        return;
      }

      if (budgetExhausted) {
        rejected.push({ file: item.filename, reason: 'Budget cap exceeded' });
        return;
      }

      const tag = await this.visualCheck!.tagVehiclePhoto(
        preparedBytes,
        preparedMimetype,
        {
          jobId: importJobId,
          reservationKey: `vehicle-tag:${idx}:${sha256.slice(0, 12)}`,
        },
      );
      if (tag.status === 'unavailable') {
        if (tag.budgetExceeded) budgetExhausted = true;
        rejected.push({ file: item.filename, reason: tag.reason });
        return;
      }

      const taggedAt = new Date().toISOString();
      const vehicle: EngineMediaLibraryVehicle = {
        make: tag.make,
        model: tag.model,
        generation: tag.generation,
        yearFrom: tag.yearFrom,
        yearTo: tag.yearTo,
        identityKey: tag.identityKey,
        view: tag.view,
        visibleParts: tag.visibleParts,
        tagStatus: tag.status,
        tagReason: tag.reason,
        taggedBy: 'vision',
        taggedAt,
      };
      const keys = vehiclePhotoKeys(entryName, {
        tagStatus: tag.status,
        identityKey: tag.identityKey,
        make: tag.make,
        model: tag.model,
        generation: tag.generation,
      });

      const provenance: EngineMediaLibraryProvenance = {
        provider: VEHICLE_PHOTO_IMPORT_PROVIDER,
        uploadedBy: actor.email || actor.id,
        originalFilename: item.filename,
      };

      try {
        await this.entries.create({
          name: entryName,
          nameAr: null,
          aliases: [],
          kind: VEHICLE_PHOTO_KIND,
          keys,
          asset: ingested.asset,
          vehicle,
          provenance,
          createdBy: actor.id,
          createdByEmail: actor.email,
        });
      } catch (error) {
        const isDuplicate =
          (error as { code?: number })?.code === 11000 ||
          /duplicate key|E11000/i.test(
            error instanceof Error ? error.message : String(error),
          );
        if (isDuplicate) {
          duplicates += 1;
          return;
        }
        throw error;
      }

      if (tag.status === 'tagged' && tag.view) {
        imported += 1;
        tagged.push({
          file: item.filename,
          identityKey: tag.identityKey,
          view: tag.view,
          visibleParts: tag.visibleParts,
        });
      } else {
        rejected.push({ file: item.filename, reason: tag.reason });
      }
    };

    const workerCount = Math.min(
      VEHICLE_PHOTO_IMPORT_CONCURRENCY,
      extracted.images.length,
    );
    const workers = Array.from({ length: workerCount }, async () => {
      while (nextIndex < extracted.images.length) {
        const idx = nextIndex;
        nextIndex += 1;
        await processOne(idx);
      }
    });
    await Promise.all(workers);

    return { imported, duplicates, rejected, tagged };
  }

  /**
   * Cars the owner's tagged photo library can supply, grouped by make, model
   * and generation, for the odd-piece generator. Never throws.
   */
  async listVehiclePhotoHosts(): Promise<VehiclePhotoHostSummary[]> {
    try {
      const rows = await this.entries
        .aggregate<{
          _id: { make: string; model: string; generation: string | null };
          yearFrom: number | null;
          yearTo: number | null;
          views: VehiclePhotoView[];
          parts: VehiclePhotoVisiblePart[][];
          photoCount: number;
        }>([
          {
            $match: {
              kind: VEHICLE_PHOTO_KIND,
              'vehicle.tagStatus': 'tagged',
              'vehicle.view': { $ne: null },
            },
          },
          {
            $group: {
              _id: {
                make: '$vehicle.make',
                model: '$vehicle.model',
                generation: '$vehicle.generation',
              },
              yearFrom: { $min: '$vehicle.yearFrom' },
              yearTo: { $max: '$vehicle.yearTo' },
              views: { $addToSet: '$vehicle.view' },
              parts: { $addToSet: '$vehicle.visibleParts' },
              photoCount: { $sum: 1 },
            },
          },
          { $sort: { '_id.make': 1, '_id.model': 1 } },
        ])
        .exec();
      return rows
        .filter((row) => row._id?.make && row._id?.model)
        .map((row) => ({
          make: row._id.make,
          model: row._id.model,
          generation: row._id.generation ?? null,
          yearFrom: row.yearFrom ?? null,
          yearTo: row.yearTo ?? null,
          views: [...row.views].sort(),
          parts: [...new Set(row.parts.flat())].sort(),
          photoCount: row.photoCount,
        }));
    } catch {
      return [];
    }
  }

  /**
   * Finds tagged `vehicle-photo` entries matching an odd-piece media intent,
   * ordered by view exactness, generation/year fit, unused status, and model
   * overlap. Never throws: falls back cleanly to Commons discovery on DB errors.
   */
  async findVehiclePhotos(
    query: VehiclePhotoMatchQuery,
    usedAssetUrls?: ReadonlySet<string>,
  ): Promise<MediaLibraryEntryView[]> {
    const requiredPart = query.intruderPartIdentity?.trim().toLowerCase();
    if (!requiredPart || !query.targetVehicleIdentity?.trim()) return [];
    const views = compatibleVehicleViews(query.viewType);
    try {
      const rows = await this.entries
        .find({
          kind: VEHICLE_PHOTO_KIND,
          'vehicle.tagStatus': 'tagged',
          'vehicle.view': { $in: [...views] },
          'vehicle.visibleParts': requiredPart,
        })
        .limit(200)
        .lean()
        .exec();
      const viewsList = rows.map((row) => this.view(row));
      return rankVehiclePhotoEntries(viewsList, query, usedAssetUrls);
    } catch {
      return [];
    }
  }

  /** Removes the entry only. Candidates that already use the picture keep it. */
  async remove(id: string): Promise<{ id: string }> {
    if (!isValidObjectId(id)) {
      throw new NotFoundException('Library entry not found');
    }
    const result = await this.entries.deleteOne({ _id: id }).exec();
    if (result.deletedCount !== 1) {
      throw new NotFoundException('Library entry not found');
    }
    return { id };
  }

  /**
   * The library's pictures for a subject of this kind, under any of the names
   * given, best first; empty when it has none this question may use. Never
   * throws: the library is a shortcut, and a database hiccup must fall back to
   * searching, not fail the job.
   *
   * A picture already shown in this Scope for this challenge is left out, so
   * the engine searches for a new one. Then: not yet shown in this Scope, the
   * Admin's own choice, the least shown.
   */
  async findAll(
    names: ReadonlyArray<string | undefined>,
    kind: string,
    request: LibraryPictureRequest,
  ): Promise<MediaLibraryEntryView[]> {
    const keys = [
      ...new Set(
        names.map((name) => (name ? libraryKey(name) : '')).filter(Boolean),
      ),
    ];
    if (keys.length === 0) return [];
    try {
      const rows = (
        await this.entries
          .find({ kind, keys: { $in: keys } })
          .limit(60)
          .lean()
          .exec()
      ).filter(
        (row) =>
          !row.approval || pictureFits(row.approval.context, request.context),
      );
      if (rows.length === 0) return [];
      // The names are in order of preference: the rows the earliest name
      // matches win, so a short alias never beats a main name that also
      // matched (two rows of one kind: «Starfish Island» and «Starfish»).
      const rank = (row: { keys?: readonly string[] }) => {
        const own = new Set(row.keys ?? []);
        const at = keys.findIndex((key) => own.has(key));
        return at < 0 ? keys.length : at;
      };
      const best = Math.min(...rows.map(rank));
      const subject = rows
        .filter((row) => rank(row) === best)
        .map((row) => this.view(row));
      const uses =
        (await this.usesOf(
          subject.map((entry) => entry.asset.url),
          request.candidateId,
        )) ?? [];
      const order = (entry: MediaLibraryEntryView) => {
        const own = uses.filter((use) => use.url === entry.asset.url);
        const inScope = own.filter((use) => use.scopeKey === request.scopeKey);
        return {
          spent: inScope.some((use) => use.mechanicKey === request.mechanicKey),
          inScope: inScope.length,
          approved: entry.approval ? 1 : 0,
          total: own.length,
        };
      };
      return subject
        .map((entry) => ({ entry, at: order(entry) }))
        .filter(({ at }) => !at.spent)
        .sort(
          (a, b) =>
            a.at.inScope - b.at.inScope ||
            a.at.approved - b.at.approved ||
            a.at.total - b.at.total,
        )
        .map(({ entry }) => entry);
    } catch {
      return [];
    }
  }

  private view(
    row: EngineMediaLibraryDocument & {
      _id?: unknown;
      createdAt?: Date | string;
    },
  ): MediaLibraryEntryView {
    return {
      id: String(row._id),
      name: row.approval?.subject ?? row.name,
      nameAr: row.nameAr ?? null,
      aliases: row.aliases ?? [],
      kind: row.kind,
      asset: row.asset,
      ...(row.vehicle ? { vehicle: row.vehicle } : {}),
      ...(row.provenance ? { provenance: row.provenance } : {}),
      ...(row.approval ? { approval: row.approval } : {}),
      ...(row.rights ? { rights: row.rights } : {}),
      ...(row.visualCheck ? { visualCheck: row.visualCheck } : {}),
      createdByEmail: row.createdByEmail,
      createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
    };
  }
}
