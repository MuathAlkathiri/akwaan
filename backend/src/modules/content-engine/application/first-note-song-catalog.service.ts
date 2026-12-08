import { Logger } from '@nestjs/common';
import {
  FIRST_NOTE_FAME_TIERS,
  FIRST_NOTE_TIER_LABELS,
  FIRST_NOTE_TIER_MIN_YEAR,
  firstNoteArtistsOf,
  firstNoteTierOfVariant,
  type FirstNoteArtist,
  type FirstNoteFameTier,
} from '../domain/first-note-artists';
import type {
  ArtistSong,
  ItunesSongPreviewDiscoveryProvider,
} from '../infrastructure/itunes-song-preview.discovery';

/** How a catalog song marks the item, so a later batch does not ask it again. */
export const FIRST_NOTE_ENTITY_PREFIX = 'itunes:track:';

export const firstNoteEntityId = (trackId: number): string =>
  `${FIRST_NOTE_ENTITY_PREFIX}${trackId}`;

export interface FirstNoteCatalogSong {
  /** What the model names the song by: `S01`. */
  id: string;
  tier: FirstNoteFameTier;
  artist: FirstNoteArtist;
  track: ArtistSong;
}

export interface FirstNoteSongCatalog {
  songs: readonly FirstNoteCatalogSong[];
}

export interface FirstNoteSongCatalogOptions {
  /** The pause between two store calls: the store refuses bursts (HTTP 429). */
  spacingMs?: number;
  cacheTtlMs?: number;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  random?: () => number;
}

/** Songs offered per artist: the store ranks them, so the first are the known ones. */
const SONGS_PER_ARTIST = 6;
/** Store calls one batch may make, cache misses only. */
const MAX_LOOKUPS_PER_BATCH = 14;

/**
 * Builds the list a من أول نغمة batch picks its songs from: the store's own
 * songs of the Scope's chosen artists, tier by tier, each with the exact
 * preview its clip will be cut from.
 */
export class FirstNoteSongCatalogService {
  private readonly logger = new Logger(FirstNoteSongCatalogService.name);
  private readonly cache = new Map<
    number,
    { at: number; songs: ArtistSong[] }
  >();
  private lastCallAt = 0;
  private readonly spacingMs: number;
  private readonly cacheTtlMs: number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly now: () => number;
  private readonly random: () => number;

  constructor(
    private readonly store: Pick<
      ItunesSongPreviewDiscoveryProvider,
      'listArtistSongs'
    > &
      Partial<Pick<ItunesSongPreviewDiscoveryProvider, 'arabicNames'>>,
    options: FirstNoteSongCatalogOptions = {},
  ) {
    this.spacingMs = options.spacingMs ?? 3_200;
    this.cacheTtlMs = options.cacheTtlMs ?? 6 * 60 * 60 * 1000;
    this.sleep =
      options.sleep ??
      ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    this.now = options.now ?? (() => Date.now());
    this.random = options.random ?? Math.random;
  }

  /** Whether the Scope has chosen artists at all. */
  covers(scopeKey: string): boolean {
    return firstNoteArtistsOf(scopeKey) !== null;
  }

  /**
   * The catalog for one batch, or null when the Scope has no chosen artists
   * or the store gave nothing. Best effort per artist: one that fails is
   * skipped, and a refusal (429) stops further calls for this batch.
   */
  async build(input: {
    scopeKey: string;
    count: number;
    variantKeys: readonly (string | undefined)[];
    usedEntityIds?: readonly string[];
  }): Promise<FirstNoteSongCatalog | null> {
    const registry = firstNoteArtistsOf(input.scopeKey);
    if (!registry) return null;
    const used = new Set(input.usedEntityIds ?? []);
    const needed = this.neededPerTier(input.count, input.variantKeys, registry);
    const songs: FirstNoteCatalogSong[] = [];
    let lookups = 0;
    let refused = false;
    for (const tier of FIRST_NOTE_FAME_TIERS) {
      const want = needed[tier] ?? 0;
      const artists = registry[tier] ?? [];
      if (!want || !artists.length) continue;
      const floor = FIRST_NOTE_TIER_MIN_YEAR[tier];
      let artistsTaken = 0;
      for (const artist of this.shuffle(artists)) {
        if (artistsTaken >= want + 2) break;
        let found = this.cached(artist.artistId);
        if (!found) {
          if (refused || lookups >= MAX_LOOKUPS_PER_BATCH) continue;
          lookups += 1;
          try {
            found = await this.lookup(artist);
          } catch (error) {
            const message =
              error instanceof Error ? error.message : String(error);
            this.logger.warn(
              `song catalog: ${artist.itunesName} unavailable (${message})`,
            );
            if (/\b429\b/.test(message)) refused = true;
            continue;
          }
        }
        const usable = found
          .filter(
            (track) =>
              floor === null ||
              (track.releaseYear !== undefined && track.releaseYear >= floor),
          )
          .filter((track) => !used.has(firstNoteEntityId(track.trackId)))
          .slice(0, SONGS_PER_ARTIST);
        if (!usable.length) continue;
        artistsTaken += 1;
        for (const track of usable) {
          songs.push({
            id: `S${String(songs.length + 1).padStart(2, '0')}`,
            tier,
            artist,
            track,
          });
        }
      }
    }
    return songs.length ? { songs } : null;
  }

  /**
   * The Arabic title and album Apple Music shows for a chosen track. Best
   * effort: empty when the page cannot be read.
   */
  async arabicNames(
    trackId: number,
  ): Promise<{ title?: string; album?: string }> {
    if (!this.store.arabicNames) return {};
    try {
      return await this.store.arabicNames(trackId);
    } catch (error) {
      this.logger.warn(
        `song catalog: Arabic names of ${trackId} unavailable (${error instanceof Error ? error.message : String(error)})`,
      );
      return {};
    }
  }

  /**
   * Slots per tier. A slot with no tier template (a plan from before the
   * tiers, or none at all) is spread over every tier the Scope has.
   */
  private neededPerTier(
    count: number,
    variantKeys: readonly (string | undefined)[],
    registry: NonNullable<ReturnType<typeof firstNoteArtistsOf>>,
  ): Partial<Record<FirstNoteFameTier, number>> {
    const needed: Partial<Record<FirstNoteFameTier, number>> = {};
    let untiered = 0;
    for (let ordinal = 0; ordinal < count; ordinal += 1) {
      const tier = firstNoteTierOfVariant(variantKeys[ordinal]);
      if (tier && registry[tier]?.length) {
        needed[tier] = (needed[tier] ?? 0) + 1;
      } else {
        untiered += 1;
      }
    }
    if (untiered) {
      const tiers = FIRST_NOTE_FAME_TIERS.filter(
        (tier) => registry[tier]?.length,
      );
      const share = Math.ceil(untiered / Math.max(tiers.length, 1));
      for (const tier of tiers) needed[tier] = (needed[tier] ?? 0) + share;
    }
    return needed;
  }

  private cached(artistId: number): ArtistSong[] | null {
    const hit = this.cache.get(artistId);
    if (!hit || this.now() - hit.at > this.cacheTtlMs) return null;
    return hit.songs;
  }

  private async lookup(artist: FirstNoteArtist): Promise<ArtistSong[]> {
    const wait = this.lastCallAt + this.spacingMs - this.now();
    if (this.lastCallAt && wait > 0) await this.sleep(wait);
    this.lastCallAt = this.now();
    const songs = await this.store.listArtistSongs(
      { artistId: artist.artistId, name: artist.itunesName },
      { limit: 25 },
    );
    this.cache.set(artist.artistId, { at: this.now(), songs });
    return songs;
  }

  private shuffle<T>(items: readonly T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
}

/** The catalog as the model reads it, grouped by tier. */
export function formatFirstNoteSongCatalog(
  catalog: FirstNoteSongCatalog | null | undefined,
): string {
  if (!catalog?.songs.length) return '';
  const lines: string[] = [
    '## SONG CATALOG (id | artist | store title | album | year)',
    "Every song comes from this list: put its id in songId. Never a song that is not listed, and never one id twice. Pick from the tier the slot's Direction names. The store writes Arabic titles in Latin letters: write the title in Arabic as fans write it in songTitleAr. Within a tier, prefer the songs a follower of this Scope knows best; skip any you do not recognise.",
  ];
  for (const tier of FIRST_NOTE_FAME_TIERS) {
    const songs = catalog.songs.filter((song) => song.tier === tier);
    if (!songs.length) continue;
    lines.push(`### ${FIRST_NOTE_TIER_LABELS[tier]}`);
    for (const song of songs) {
      lines.push(
        [
          song.id,
          `${song.artist.itunesName} (${song.artist.nameAr})`,
          song.track.trackName,
          song.track.collectionName ?? '',
          song.track.releaseYear ?? '',
        ].join(' | '),
      );
    }
  }
  return lines.join('\n');
}
