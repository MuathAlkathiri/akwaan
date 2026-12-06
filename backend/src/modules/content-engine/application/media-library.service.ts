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
import { Model, isValidObjectId } from 'mongoose';
import { AuthenticatedUser } from '../../auth/auth.types';
import { BOMB_IMAGE_KINDS } from '../domain/candidate-media-intent';
import {
  DiscoveredMedia,
  licenceNoteOf,
  subjectTokens,
} from '../domain/media-discovery';
import { FACE_SUBJECTS } from '../domain/football/player-faces';
import { EngineImageIngestionService } from '../infrastructure/engine-image-ingestion.service';
import { MediaDiscoveryService } from './media-discovery.service';
import { EngineMediaLibraryDocument } from '../schemas/engine-media-library.schema';

export const MEDIA_LIBRARY_PROVIDER = 'media-library';

export interface MediaLibraryEntryView {
  id: string;
  name: string;
  nameAr: string | null;
  aliases: string[];
  kind: string;
  asset: EngineMediaLibraryDocument['asset'];
  createdByEmail: string;
  createdAt: string | null;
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

/** A subject's name as a set of comparable words, order ignored. */
export function libraryKey(name: string): string {
  return [...new Set(subjectTokens(name))].sort().join(' ');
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
  constructor(
    @InjectModel(EngineMediaLibraryDocument.name)
    private readonly entries: Model<EngineMediaLibraryDocument>,
    private readonly ingestion: EngineImageIngestionService,
    /**
     * Optional on purpose: with no provider switched on the library still
     * takes uploads, which is what it did before suggestions existed.
     */
    @Optional() private readonly discovery?: MediaDiscoveryService,
  ) {}

  async list(): Promise<MediaLibraryEntryView[]> {
    const rows = await this.entries
      .find()
      .sort({ kind: 1, name: 1 })
      .limit(1000)
      .lean()
      .exec();
    return rows.map((row) => this.view(row));
  }

  /**
   * Every face the library holds, by library key.
   *
   * One read for a whole badge. The composer asks eleven times and the map
   * answers from memory, instead of eleven queries for one picture.
   */
  async heldFaceUrls(): Promise<ReadonlyMap<string, string>> {
    const rows = await this.entries
      .find({ kind: 'person' })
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
      .find({ kind: 'person' })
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
      keys: [
        ...new Set(
          [name, nameAr ?? '', ...aliases].map(libraryKey).filter(Boolean),
        ),
      ],
      kind,
    };
  }

  /**
   * One subject, one picture per kind.
   *
   * A second entry under a name another already answers to would make which
   * of them is used a matter of luck.
   */
  private async refuseClash(kind: string, keys: string[]): Promise<void> {
    const clash = await this.entries
      .findOne({ kind, keys: { $in: keys } })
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
   * The library's picture for a subject of this kind, under any of the names
   * given, or null. Never throws: the library is a shortcut, and a database
   * hiccup must fall back to searching, not fail the job.
   */
  async find(
    names: ReadonlyArray<string | undefined>,
    kind: string,
  ): Promise<MediaLibraryEntryView | null> {
    const keys = [
      ...new Set(
        names.map((name) => (name ? libraryKey(name) : '')).filter(Boolean),
      ),
    ];
    if (keys.length === 0) return null;
    try {
      const row = await this.entries
        .findOne({ kind, keys: { $in: keys } })
        .lean()
        .exec();
      return row ? this.view(row) : null;
    } catch {
      return null;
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
      name: row.name,
      nameAr: row.nameAr ?? null,
      aliases: row.aliases ?? [],
      kind: row.kind,
      asset: row.asset,
      createdByEmail: row.createdByEmail,
      createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
    };
  }
}
