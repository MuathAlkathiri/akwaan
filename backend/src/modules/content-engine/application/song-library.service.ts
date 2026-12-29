import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import {
  SONG_LIBRARY_STATUSES,
  songRecordOfPin,
  type SongLibraryRecord,
  type SongLibraryStatus,
} from '../domain/song-library';
import { riyadhDayStart } from '../../admin-overview/domain/overview';
import { createDeterministicRng } from '../domain/creative-slot-allocator';
import {
  MUSIC_SCOPES,
  viralPartIssue,
  type SongViralPart,
} from '../domain/song-sources';
import { songTaste, weaveByTaste } from '../domain/song-taste';
import { SongLibraryFeed } from './song-library-feed.service';
import { EngineSongLibraryDocument } from '../schemas/engine-song-library.schema';
import {
  EngineSongSingerDocument,
  type SongSingerStatus,
} from '../schemas/engine-song-source.schema';
import { CANONICAL_SCOPE_ALIASES } from './authoring-target-aliases';

/** More than one Scope's list; the page takes the next ones when it reloads. */
const LIST_LIMIT = 500;
const TICK = ['opening-gives-title'];
const FLAGS = { $ifNull: ['$flags', []] };

export interface SongLibraryView extends SongLibraryRecord {
  id: string;
}

export type SongLibraryScopeCount = { scopeKey: string; name: string } & Record<
  SongLibraryStatus,
  number
>;

/** A song of a question, as the question carries it. */
export interface QuestionSong {
  trackId: number;
  title: string;
  singer: string;
}

/** The store songs a question plays: a sound question's, or its one song. */
export function questionSongs(authoring: unknown): QuestionSong[] {
  const { songSound, audioIntent } = (authoring ?? {}) as {
    songSound?: { songs?: Array<Partial<QuestionSong>> };
    audioIntent?: {
      songTrack?: { trackId: number; trackName: string; artistName: string };
    };
  };
  const track = audioIntent?.songTrack;
  return [
    ...(songSound?.songs ?? []),
    ...(track
      ? [
          {
            trackId: track.trackId,
            title: track.trackName,
            singer: track.artistName,
          },
        ]
      : []),
  ].flatMap(({ trackId, title, singer }) =>
    trackId ? [{ trackId, title: title ?? '', singer: singer ?? '' }] : [],
  );
}

export interface SongSingerView {
  id: string;
  nameLatin: string;
  nameAr: string | null;
  suggestedScopeKey: string | null;
  evidence: { songs: number; days: number; examples: string[] };
}

/** The owner's side of the song library: read the songs, decide each once. */
@Injectable()
export class SongLibraryService {
  constructor(
    @InjectModel(EngineSongLibraryDocument.name)
    private readonly songs: Model<EngineSongLibraryDocument>,
    @Optional() private readonly feed?: SongLibraryFeed,
    @Optional()
    @InjectModel(EngineSongSingerDocument.name)
    private readonly singers?: Model<EngineSongSingerDocument>,
  ) {}

  async list(filter: {
    status: SongLibraryStatus;
    scopeKey?: string;
  }): Promise<{ songs: SongLibraryView[]; scopes: SongLibraryScopeCount[] }> {
    // Waiting songs come in the order of the owner's taste, which only all of
    // them together can say.
    const taste =
      filter.status === 'proposed' ? (this.feed?.decided() ?? []) : [];
    const found = this.songs
      .find({
        status: filter.status,
        ...(filter.scopeKey ? { scopeKey: filter.scopeKey } : {}),
      })
      .sort({ scopeKey: 1, 'fame.days': -1, trackId: 1 });
    const [rows, counts] = await Promise.all([
      (taste.length ? found : found.limit(LIST_LIMIT)).lean().exec(),
      this.songs
        .aggregate<{
          _id: { scopeKey: string; status: SongLibraryStatus };
          count: number;
        }>([
          {
            $group: {
              _id: { scopeKey: '$scopeKey', status: '$status' },
              count: { $sum: 1 },
            },
          },
        ])
        .exec(),
    ]);
    const scopes = new Map<string, SongLibraryScopeCount>();
    for (const { _id, count } of counts) {
      const scope = scopes.get(_id.scopeKey) ?? {
        scopeKey: _id.scopeKey,
        name: scopeName(_id.scopeKey),
        ...(Object.fromEntries(
          SONG_LIBRARY_STATUSES.map((status) => [status, 0]),
        ) as Record<SongLibraryStatus, number>),
      };
      scope[_id.status] = count;
      scopes.set(_id.scopeKey, scope);
    }
    return {
      songs: (taste.length ? byTaste(rows, taste) : rows)
        .slice(0, LIST_LIMIT)
        .map((row) => this.view(row)),
      scopes: [...scopes.values()].sort((a, b) =>
        a.name.localeCompare(b.name, 'ar'),
      ),
    };
  }

  /** `proposed` puts a song back among the waiting ones (undo). */
  async decide(
    id: string,
    choice: {
      status: SongLibraryStatus;
      openingGivesTitle?: boolean;
      trendOnly?: boolean;
      viralPart?: SongViralPart | null;
    },
    adminId: string,
  ): Promise<SongLibraryView> {
    const issue = choice.viralPart ? viralPartIssue(choice.viralPart) : null;
    if (issue) throw new BadRequestException(issue);
    const decided =
      choice.status === 'approved' || choice.status === 'rejected';
    const row = isValidObjectId(id)
      ? await this.songs
          .findOneAndUpdate(
            { _id: id },
            [
              {
                $set: {
                  status: choice.status,
                  decidedBy: decided ? adminId : null,
                  decidedAt: decided ? new Date() : null,
                  ...(choice.openingGivesTitle === undefined
                    ? {}
                    : {
                        flags: choice.openingGivesTitle
                          ? { $setUnion: [FLAGS, TICK] }
                          : { $setDifference: [FLAGS, TICK] },
                      }),
                  ...(choice.trendOnly === undefined
                    ? {}
                    : { trendOnly: choice.trendOnly }),
                  ...(choice.viralPart === undefined
                    ? {}
                    : { viralPart: { $literal: choice.viralPart } }),
                },
              },
            ],
            { new: true },
          )
          .lean()
          .exec()
      : null;
    if (!row) throw new NotFoundException('Song not found');
    await this.feed?.refresh();
    return this.view(row);
  }

  /** Turns songs down for good, those not in the library yet included. */
  async block(
    scopeKey: string,
    songs: readonly QuestionSong[],
    adminId: string,
  ): Promise<void> {
    const decision = {
      status: 'rejected' as const,
      decidedBy: adminId,
      decidedAt: new Date(),
    };
    for (const { trackId, title, singer } of songs) {
      const { matchedCount } = await this.songs
        .updateMany({ trackId }, { $set: decision })
        .exec();
      if (matchedCount) continue;
      const pin = this.feed
        ?.firstNotePins()
        [scopeKey]?.songs.find((song) => song.trackId === trackId);
      await this.songs.create({
        ...(pin
          ? songRecordOfPin(scopeKey, pin)
          : {
              scopeKey,
              trackId,
              // Known by its track alone; a live question kept no more.
              artistId: 0,
              titleStore: title || String(trackId),
              singerAr: singer || 'غير معروف',
              singerLatin: singer || 'unknown',
              fame: { source: 'owner-list' as const },
            }),
        ...decision,
      });
    }
    await this.feed?.refresh();
  }

  /** Singers the engine met in the chart, waiting for a person. */
  async newSingers(): Promise<{
    singers: SongSingerView[];
    scopes: Array<{ scopeKey: string; name: string }>;
  }> {
    const rows =
      (await this.singers
        ?.find({ status: 'proposed' })
        .sort({ 'evidence.days': -1 })
        .limit(LIST_LIMIT)
        .lean()
        .exec()) ?? [];
    return {
      singers: rows.map((row) => ({
        id: String(row._id),
        nameLatin: row.nameLatin,
        nameAr: row.nameAr ?? null,
        suggestedScopeKey: row.suggestedScopeKey ?? null,
        evidence: row.evidence,
      })),
      scopes: MUSIC_SCOPES.map((scopeKey) => ({
        scopeKey,
        name: scopeName(scopeKey),
      })),
    };
  }

  /** Once a singer is confirmed for a Scope, their songs may be found. */
  async decideSinger(
    id: string,
    choice: {
      status: Exclude<SongSingerStatus, 'proposed'>;
      scopeKey?: string;
      nameAr?: string;
    },
    adminId: string,
  ): Promise<void> {
    const confirmed = choice.status === 'confirmed';
    if (confirmed && !(choice.scopeKey && choice.nameAr))
      throw new BadRequestException(
        'A confirmed singer needs a Scope and an Arabic name',
      );
    const row = isValidObjectId(id)
      ? await this.singers
          ?.findOneAndUpdate(
            {
              _id: id,
              // Without a store page there is nothing to read songs from.
              ...(confirmed ? { 'artistIds.0': { $exists: true } } : {}),
            },
            {
              $set: {
                status: choice.status,
                scopeKey: confirmed ? choice.scopeKey : null,
                ...(confirmed ? { nameAr: choice.nameAr } : {}),
                decidedBy: adminId,
                decidedAt: new Date(),
              },
            },
            { new: true },
          )
          .lean()
          .exec()
      : null;
    if (!row) throw new NotFoundException('Singer not found');
  }

  private view(row: SongLibraryRecord & { _id: unknown }): SongLibraryView {
    return {
      id: String(row._id),
      scopeKey: row.scopeKey,
      trackId: row.trackId,
      artistId: row.artistId,
      titleAr: row.titleAr ?? null,
      titleSource: row.titleSource ?? null,
      titleStore: row.titleStore,
      alternates: row.alternates ?? [],
      singerAr: row.singerAr,
      singerLatin: row.singerLatin,
      year: row.year ?? null,
      yearSource: row.yearSource ?? null,
      fame: row.fame,
      status: row.status,
      flags: row.flags ?? [],
      lyric: row.lyric ?? null,
      previewUrl: row.previewUrl ?? null,
      trendOnly: row.trendOnly ?? false,
      viralPart: row.viralPart ?? null,
    };
  }
}

/**
 * Scope by Scope, the likeliest first and one in four at random. The draw is
 * the same all day, so a list read again does not move under the owner.
 */
function byTaste<T extends SongLibraryRecord>(
  rows: readonly T[],
  decided: readonly SongLibraryRecord[],
): T[] {
  const score = songTaste(decided);
  const today = riyadhDayStart(new Date()).toISOString();
  return [...new Set(rows.map(({ scopeKey }) => scopeKey))].flatMap(
    (scopeKey) =>
      weaveByTaste(
        [
          rows
            .filter((row) => row.scopeKey === scopeKey)
            .map((row) => ({ row, score: score(row) }))
            .sort((a, b) => b.score - a.score)
            .map(({ row }) => row),
        ],
        createDeterministicRng(`${scopeKey}/${today}`),
      ),
  );
}

const scopeName = (scopeKey: string): string =>
  CANONICAL_SCOPE_ALIASES[scopeKey]?.find((name) =>
    /[\u0600-\u06FF]/.test(name),
  ) ?? scopeKey;
