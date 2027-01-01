import { readFile } from 'fs/promises';
import { dirname, join } from 'path';
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  SongSingers,
  type LibrarySinger,
} from '../../content-engine/domain/song-singers';
import { EngineSongLibraryDocument } from '../../content-engine/schemas/engine-song-library.schema';
import {
  ARTIST_PERSON_PREFIX,
  EA_PLAYER_PERSON_PREFIX,
  PLAYER_PERSON_PREFIX,
  TRACK_PERSON_PREFIX,
} from '../../world-content/domain/draw-people';

/** Names every person a reference stands for; a cover's song has two. */
export type NamePeople = (references: readonly string[]) => string[];

/** A song added to the library is known here within this long. */
const FRESH_MS = 10 * 60_000;
/** Each has the players it was the first to need. */
const PLAYER_PATHS = ['old-cards.json', 'event-cards.json'].map((file) =>
  join('content-sources/video-games/fifa', file),
);

export const namePeopleBy =
  (
    singers: SongSingers,
    players: ReadonlyMap<string, string> = new Map(),
  ): NamePeople =>
  (references) => [
    ...new Set(
      references.flatMap((reference) => {
        const after = (prefix: string) =>
          reference.startsWith(prefix)
            ? reference.slice(prefix.length)
            : undefined;
        const track = after(TRACK_PERSON_PREFIX);
        if (track !== undefined) return singers.ofTrack(track);
        const artist = after(ARTIST_PERSON_PREFIX);
        if (artist !== undefined) return [singers.ofArtist(Number(artist))];
        const player = players.get(after(EA_PLAYER_PERSON_PREFIX) ?? '');
        return [player ? `${PLAYER_PERSON_PREFIX}${player}` : reference];
      }),
    ),
  ];

/**
 * Reads who a question's references stand for. Read only: the song library is
 * the Content Engine's. It holds the answer in memory, and a database that
 * does not answer costs a draw nothing but this preference.
 */
@Injectable()
export class DrawPeopleReader {
  private readonly logger = new Logger(DrawPeopleReader.name);
  private held?: { at: number; name: NamePeople };
  private reading?: Promise<NamePeople>;
  private players?: Promise<ReadonlyMap<string, string>>;

  constructor(
    @InjectModel(EngineSongLibraryDocument.name)
    private readonly library: Model<EngineSongLibraryDocument>,
  ) {}

  async namer(): Promise<NamePeople> {
    if (this.held && Date.now() - this.held.at < FRESH_MS)
      return this.held.name;
    this.reading ??= this.read().finally(() => {
      this.reading = undefined;
    });
    // Once there is an answer, no launch waits for the next one.
    return this.held?.name ?? this.reading;
  }

  private async read(): Promise<NamePeople> {
    this.players ??= readPlayers();
    let songs: LibrarySinger[] = [];
    try {
      songs = await this.library
        .find({}, { trackId: 1, artistId: 1, singerAr: 1, singerLatin: 1 })
        .lean<LibrarySinger[]>()
        .exec();
    } catch (error) {
      this.logger.warn(
        `song library not read: ${error instanceof Error ? error.message : String(error)}`,
      );
      if (this.held) {
        this.held.at = Date.now();
        return this.held.name;
      }
    }
    const name = namePeopleBy(new SongSingers(songs), await this.players);
    this.held = { at: Date.now(), name };
    return name;
  }
}

/** EA's id of each player to the name the FIFA card families use. */
export async function readPlayers(): Promise<ReadonlyMap<string, string>> {
  const lists = await Promise.all(PLAYER_PATHS.map(playersOf));
  return new Map(lists.flat());
}

async function playersOf(path: string): Promise<Array<[string, string]>> {
  for (let at = process.cwd(); ; at = dirname(at)) {
    try {
      const { players } = JSON.parse(
        await readFile(join(at, path), 'utf8'),
      ) as { players: Array<{ key: string; id: number }> };
      return players.map(({ key, id }) => [String(id), key]);
    } catch {
      if (dirname(at) === at) return [];
    }
  }
}
