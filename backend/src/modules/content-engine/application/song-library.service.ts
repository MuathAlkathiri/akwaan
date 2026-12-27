import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import {
  SONG_LIBRARY_STATUSES,
  type SongLibraryRecord,
  type SongLibraryStatus,
} from '../domain/song-library';
import { riyadhDayStart } from '../../admin-overview/domain/overview';
import { createDeterministicRng } from '../domain/creative-slot-allocator';
import { songTaste, weaveByTaste } from '../domain/song-taste';
import { SongLibraryFeed } from './song-library-feed.service';
import { EngineSongLibraryDocument } from '../schemas/engine-song-library.schema';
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

/** The owner's side of the song library: read the songs, decide each once. */
@Injectable()
export class SongLibraryService {
  constructor(
    @InjectModel(EngineSongLibraryDocument.name)
    private readonly songs: Model<EngineSongLibraryDocument>,
    @Optional() private readonly feed?: SongLibraryFeed,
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
    choice: { status: SongLibraryStatus; openingGivesTitle?: boolean },
    adminId: string,
  ): Promise<SongLibraryView> {
    const decided = choice.status !== 'proposed';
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
