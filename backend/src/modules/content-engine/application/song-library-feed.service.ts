import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { FirstNoteSongRegistry } from '../domain/first-note-songs';
import { FIRST_NOTE_SONG_REGISTRY } from '../domain/first-note-songs.data';
import type { SongLibraryRecord } from '../domain/song-library';
import { withLibraryPins } from '../domain/song-library-bank';
import { EngineSongLibraryDocument } from '../schemas/engine-song-library.schema';

/** How long the songs held here may differ from the database. */
const FRESH_MS = 60_000;

/**
 * The library's decided songs, held in memory: a Scope's catalog is read
 * synchronously in many places. A decision made in Admin shows at once, and
 * one written by a script within a minute. When the database does not answer,
 * the last songs read stay, and before any the pins in code do.
 */
@Injectable()
export class SongLibraryFeed implements OnModuleInit {
  private readonly logger = new Logger(SongLibraryFeed.name);
  private songs: readonly SongLibraryRecord[] = [];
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
    return this.songs;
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
        .find({ status: { $in: ['approved', 'rejected'] } })
        .sort({ scopeKey: 1, trackId: 1 })
        .lean<SongLibraryRecord[]>()
        .exec();
      this.pins = withLibraryPins(FIRST_NOTE_SONG_REGISTRY, songs);
      this.songs = songs;
    } catch (error) {
      this.logger.warn(
        `song library not read: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
