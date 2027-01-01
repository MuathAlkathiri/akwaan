import { FIRST_NOTE_ARTIST_REGISTRY } from './first-note-artists.data';
import { storeIdsOf, type FirstNoteArtist } from './first-note-artists';
import type { FirstNoteSongRegistry } from './first-note-songs';
import { FIRST_NOTE_SONG_REGISTRY } from './first-note-songs.data';
import type { CoverSinger } from './song-covers';
import { COVER_SINGERS } from './song-covers.data';
import type { SongLibraryRecord } from './song-library';
import type { PoolSong } from './song-sound';
import { CHECKED_SINGERS } from './song-source-singers.data';
import { foldedTitle } from './song-title-match';

/** What the library says of a song's singer. */
export type LibrarySinger = Pick<
  SongLibraryRecord,
  'trackId' | 'artistId' | 'singerAr' | 'singerLatin'
>;

/**
 * Who sings each song, under one name each (owner, 2027-01-01). A singer has
 * an Arabic name, a Latin one and sometimes two store ids, and each list knows
 * them by another: whoever shares a name or an id is one person here.
 */
export class SongSingers {
  private readonly parents = new Map<string, string>();
  private readonly tracks = new Map<string, readonly string[]>();

  constructor(
    library: readonly LibrarySinger[] = [],
    sources: {
      pins?: FirstNoteSongRegistry;
      covers?: readonly CoverSinger[];
    } = {},
  ) {
    const artist = (one: FirstNoteArtist) =>
      this.singer(storeIdsOf(one), [
        one.nameAr,
        one.name,
        one.itunesName,
        ...(one.alsoCreditedAs ?? []).map(({ itunesName }) => itunesName),
      ]);
    for (const tiers of Object.values(FIRST_NOTE_ARTIST_REGISTRY))
      for (const artists of Object.values(tiers ?? {})) artists.forEach(artist);
    for (const singers of Object.values(CHECKED_SINGERS))
      for (const one of singers)
        this.singer(one.artistIds, [one.nameAr, one.nameLatin, ...one.names]);
    for (const { songs } of Object.values(
      sources.pins ?? FIRST_NOTE_SONG_REGISTRY,
    ))
      for (const pin of songs)
        this.tracks.set(String(pin.trackId), [artist(pin.artist)]);
    for (const song of library)
      this.tracks.set(String(song.trackId), [
        this.singer([song.artistId], [song.singerAr, song.singerLatin]),
      ]);
    // The voice is what is heard; whose song it is counts as well.
    for (const voice of sources.covers ?? COVER_SINGERS) {
      const heard = this.singer([voice.artistId], [voice.nameAr]);
      for (const { trackId, original } of voice.songs)
        this.tracks.set(String(trackId), [heard, this.singer([], [original])]);
    }
  }

  ofTrack(trackId: string | number): string[] {
    return [
      ...new Set(
        (this.tracks.get(String(trackId)) ?? []).map((key) => this.root(key)),
      ),
    ];
  }

  ofArtist(artistId: number): string {
    return this.root(`id:${artistId}`);
  }

  /** The singers of a song about to be asked; none for a cartoon's theme. */
  ofSong(song: PoolSong): string[] {
    const known = this.ofTrack(song.id);
    if (known.length) return known;
    if (song.artistId !== null) return [this.ofArtist(song.artistId)];
    const name = foldedTitle(song.singer);
    return name ? [this.root(`name:${name}`)] : [];
  }

  private singer(
    ids: readonly number[],
    names: readonly (string | undefined)[],
  ): string {
    const keys = [
      ...ids.map((id) => `id:${id}`),
      ...names.flatMap((name) => {
        const folded = foldedTitle(name ?? '');
        return folded ? [`name:${folded}`] : [];
      }),
    ];
    const [first = '', ...rest] = keys;
    for (const key of rest) this.parents.set(this.root(key), this.root(first));
    return first;
  }

  private root(key: string): string {
    let at = key;
    for (;;) {
      const above = this.parents.get(at);
      if (above === undefined || above === at) return at;
      at = above;
    }
  }
}
