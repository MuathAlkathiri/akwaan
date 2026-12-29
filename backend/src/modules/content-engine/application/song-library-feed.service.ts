import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { FirstNoteSongRegistry } from '../domain/first-note-songs';
import { FIRST_NOTE_SONG_REGISTRY } from '../domain/first-note-songs.data';
import type { SongLibraryRecord } from '../domain/song-library';
import { withLibraryPins } from '../domain/song-library-bank';
import { trendOnlyCheck, type SongNamed } from '../domain/song-sources';
import { foldedTitle } from '../domain/song-title-match';
import { EngineSongLibraryDocument } from '../schemas/engine-song-library.schema';

/** How long the songs held here may differ from the database. */
const FRESH_MS = 60_000;

/**
 * The library's songs that may be used, or must not be, held in memory: a Scope's catalog is read
 * synchronously in many places. A decision made in Admin shows at once, and
 * one written by a script within a minute. When the database does not answer,
 * the last songs read stay, and before any the pins in code do.
 */
@Injectable()
export class SongLibraryFeed implements OnModuleInit {
  private readonly logger = new Logger(SongLibraryFeed.name);
  private songs: readonly SongLibraryRecord[] = [];
  private byOwner: readonly SongLibraryRecord[] = [];
  private isTrend = trendOnlyCheck();
  private refused = new Set<string>();
  /** The songs as last read, so that nothing is worked out twice. */
  private asRead = '';
  private pins: FirstNoteSongRegistry = FIRST_NOTE_SONG_REGISTRY;
  private readAt = 0;
  private reading: Promise<void> | null = null;

  constructor(
    @InjectModel(EngineSongLibraryDocument.name)
    private readonly model: Model<EngineSongLibraryDocument>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.refresh();
  }

  songsOf(scopeKey: string): readonly SongLibraryRecord[] {
    this.keepFresh();
    return this.songs.filter((song) => song.scopeKey === scopeKey);
  }

  /** Every song the owner approved or turned down, of every Scope. */
  decided(): readonly SongLibraryRecord[] {
    this.keepFresh();
    return this.byOwner;
  }

  /**
   * A song no question may play, wherever it came from: the owner turned it
   * down, or it is known only as a trend.
   */
  isRefused(song: SongNamed & { artistId?: number | null }): boolean {
    this.keepFresh();
    return (
      this.refused.has(String(song.trackId)) ||
      song.titles.some(
        (title) =>
          title &&
          song.artistId &&
          this.refused.has(`${song.artistId}/${foldedTitle(title)}`),
      ) ||
      this.isTrend(song)
    );
  }

  firstNotePins(): FirstNoteSongRegistry {
    this.keepFresh();
    return this.pins;
  }

  /** Reads after every read already under way, so it sees the last write. */
  refresh(): Promise<void> {
    const run = (this.reading ?? Promise.resolve()).then(() => this.read());
    const settled = run.finally(() => {
      if (this.reading === settled) this.reading = null;
    });
    this.reading = settled;
    return settled;
  }

  private keepFresh(): void {
    if (!this.reading && Date.now() - this.readAt > FRESH_MS)
      void this.refresh();
  }

  private async read(): Promise<void> {
    this.readAt = Date.now();
    try {
      const songs = await this.model
        .find({ status: { $in: ['sourced', 'approved', 'rejected'] } })
        .sort({ scopeKey: 1, trackId: 1 })
        .lean<SongLibraryRecord[]>()
        .exec();
      const asRead = JSON.stringify(songs);
      if (asRead === this.asRead) return;
      this.asRead = asRead;
      this.pins = withLibraryPins(FIRST_NOTE_SONG_REGISTRY, songs);
      this.songs = songs;
      this.byOwner = songs.filter(({ status }) => status !== 'sourced');
      this.isTrend = trendOnlyCheck(songs.filter((song) => song.trendOnly));
      this.refused = new Set(
        songs
          .filter(({ status }) => status === 'rejected')
          .flatMap((song) => [
            String(song.trackId),
            ...[song.titleAr, song.titleStore].flatMap((title) =>
              title ? [`${song.artistId}/${foldedTitle(title)}`] : [],
            ),
          ]),
      );
    } catch (error) {
      this.logger.warn(
        `song library not read: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
