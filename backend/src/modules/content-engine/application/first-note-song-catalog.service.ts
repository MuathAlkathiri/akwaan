import { Logger } from '@nestjs/common';
import {
  FIRST_NOTE_FAME_TIERS,
  FIRST_NOTE_TIER_LABELS,
  FIRST_NOTE_TIER_MIN_YEAR,
  firstNoteArtistsOf,
  firstNoteTierOfVariant,
  storeIdsOf,
  type FirstNoteArtist,
  type FirstNoteFameTier,
} from '../domain/first-note-artists';
import {
  FIRST_NOTE_SONG_FAMES,
  FIRST_NOTE_SONG_FAME_LABELS,
  decadeLabelAr,
  firstNoteSongFameOfVariant,
  firstNoteSongsOf,
  reservedSongOwner,
  songTitleKey,
  type FirstNotePinnedSong,
  type FirstNoteSongFame,
  type FirstNoteSongRegistry,
  type FirstNoteSongScope,
} from '../domain/first-note-songs';
import { askedSongs, unusedPins } from '../domain/first-note-asked-songs';
import { showsLatinSingers } from '../domain/first-note-latin-singers';
import type { SongLibraryRecord } from '../domain/song-library';
import type { SongNamed } from '../domain/song-sources';
import { songTaste, weaveByTaste } from '../domain/song-taste';
import { FIRST_NOTE_SONG_REGISTRY } from '../domain/first-note-songs.data';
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
  /** The singer hint in a Scope that shows Latin names; absent, `nameAr`. */
  latinSinger?: string;
  /** A song a person pinned (song-level registry), with its fame. */
  pinned?: FirstNotePinnedSong;
}

export interface FirstNoteSongCatalog {
  songs: readonly FirstNoteCatalogSong[];
  /** The store did not answer for all of it: more songs may be there. */
  storeRefused?: boolean;
}

export interface FirstNoteSongCatalogOptions {
  /** The pause between two store calls: the store refuses bursts (HTTP 429). */
  spacingMs?: number;
  cacheTtlMs?: number;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  random?: () => number;
  /**
   * The pinned songs to read; absent, the real registry. Every Scope with
   * chosen artists also pins its songs, so a test of the artist path alone
   * states a Scope with no pins here. A function is asked every batch.
   */
  pinnedSongs?: FirstNoteSongRegistry | (() => FirstNoteSongRegistry);
  /**
   * The songs the owner approved or turned down, asked every batch: unused
   * pins then come in the order of their taste (`song-taste.ts`).
   */
  decidedSongs?: () => readonly SongLibraryRecord[];
  /** A song that may not be asked: turned down, or known only as a trend. */
  isRefused?: (song: SongNamed & { artistId?: number }) => boolean;
}

/** Songs offered per artist: the store ranks them, so the first are the known ones. */
const SONGS_PER_ARTIST = 6;
/** Pinned songs offered beyond what a fame's slots need, so the model can choose. */
const PINNED_SPARE_PER_FAME = 4;
/** Store calls one batch may make once it has a song, cache misses only. */
const MAX_LOOKUPS_PER_BATCH = 14;

/** A refusal, not an answer: the store throttles with 403 as well as 429. */
const STORE_REFUSED = /\b(403|429)\b/;

interface StoreCalls {
  lookups: number;
  /** It refused, so nothing more is asked of it for this batch. */
  refused: boolean;
  /** Some singer went unread: what was found is not all there is. */
  incomplete: boolean;
}

/**
 * Builds the list a من أول نغمة batch picks its songs from: the Scope's own
 * pinned songs, then the store's songs of its chosen artists, tier by tier,
 * each with the exact preview its clip will be cut from.
 */
export class FirstNoteSongCatalogService {
  private readonly logger = new Logger(FirstNoteSongCatalogService.name);
  private readonly cache = new Map<
    number,
    { at: number; songs: ArtistSong[] }
  >();
  private readonly trackCache = new Map<
    number,
    { at: number; song: ArtistSong }
  >();
  private lastCallAt = 0;
  private readonly spacingMs: number;
  private readonly cacheTtlMs: number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly now: () => number;
  private readonly random: () => number;
  private readonly readPins: () => FirstNoteSongRegistry;
  private readonly decidedSongs: () => readonly SongLibraryRecord[];
  private readonly isRefused: NonNullable<
    FirstNoteSongCatalogOptions['isRefused']
  >;

  constructor(
    private readonly store: Pick<
      ItunesSongPreviewDiscoveryProvider,
      'listArtistSongs'
    > &
      Partial<
        Pick<ItunesSongPreviewDiscoveryProvider, 'arabicNames' | 'lookupTracks'>
      >,
    options: FirstNoteSongCatalogOptions = {},
  ) {
    const pins = options.pinnedSongs ?? FIRST_NOTE_SONG_REGISTRY;
    this.readPins = typeof pins === 'function' ? pins : () => pins;
    this.decidedSongs = options.decidedSongs ?? (() => []);
    this.isRefused = options.isRefused ?? (() => false);
    this.spacingMs = options.spacingMs ?? 3_200;
    this.cacheTtlMs = options.cacheTtlMs ?? 6 * 60 * 60 * 1000;
    this.sleep =
      options.sleep ??
      ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    this.now = options.now ?? (() => Date.now());
    this.random = options.random ?? Math.random;
  }

  private get pinnedSongs(): FirstNoteSongRegistry {
    return this.readPins();
  }

  /** Whether the Scope has chosen artists, or pinned songs, at all. */
  covers(scopeKey: string): boolean {
    return (
      firstNoteSongsOf(scopeKey, this.pinnedSongs) !== null ||
      firstNoteArtistsOf(scopeKey) !== null
    );
  }

  /** The Scope's pinned songs no question has asked yet. */
  unusedCount(scopeKey: string, usedEntityIds: readonly string[]): number {
    const pinned = firstNoteSongsOf(scopeKey, this.pinnedSongs);
    return pinned ? unusedPins(scopeKey, pinned, usedEntityIds).length : 0;
  }

  /**
   * The catalog for one batch, or null when no song is left: the Scope's
   * unused pins, and the store songs of its chosen artists for the slots the
   * pins cannot fill. From 2026-12-14 a pinned Scope read its pins only, and
   * the model named the rest; it never does now (owner, 2026-12-25).
   *
   * Best effort per artist: one that fails is skipped, and a refusal stops
   * further calls for this batch. `storeRefused` says songs may be missing.
   */
  async build(input: {
    scopeKey: string;
    count: number;
    variantKeys: readonly (string | undefined)[];
    usedEntityIds?: readonly string[];
    /** Questions each song is in already, by track id, of every family. */
    songUses?: ReadonlyMap<string, number>;
    /** Questions of the Scope each song's singer is in already. */
    singerUses?: (trackId: number) => number;
  }): Promise<FirstNoteSongCatalog | null> {
    const pinned = firstNoteSongsOf(input.scopeKey, this.pinnedSongs);
    const fromPins = pinned
      ? await this.buildFromPins(input, pinned)
      : { songs: [] };
    const songs: FirstNoteCatalogSong[] = [...fromPins.songs];
    const state: StoreCalls = {
      lookups: 0,
      refused: false,
      incomplete: Boolean(fromPins.storeRefused),
    };
    const missing = input.count - songs.length;
    if (missing > 0 && !state.incomplete && takesStoreSongs(pinned)) {
      await this.addStoreSongs({ ...input, count: missing }, songs, state);
    }
    if (!songs.length && !state.incomplete) return null;
    return { songs, ...(state.incomplete ? { storeRefused: true } : {}) };
  }

  /** The store songs of the Scope's chosen artists, for `count` slots. */
  private async addStoreSongs(
    input: {
      scopeKey: string;
      count: number;
      variantKeys: readonly (string | undefined)[];
      usedEntityIds?: readonly string[];
    },
    songs: FirstNoteCatalogSong[],
    state: StoreCalls,
  ): Promise<void> {
    const registry = firstNoteArtistsOf(input.scopeKey);
    if (!registry) return;
    const asked = askedSongs(
      input.scopeKey,
      input.usedEntityIds ?? [],
      this.pinnedSongs,
    );
    const needed = this.neededPerTier(input.count, input.variantKeys, registry);
    const tried = new Set<FirstNoteFameTier>();
    let unmet = 0;
    for (const tier of FIRST_NOTE_FAME_TIERS) {
      const want = needed[tier] ?? 0;
      if (!want || !registry[tier]?.length) continue;
      tried.add(tier);
      const added = await this.collectTier(
        tier,
        want,
        registry,
        asked,
        songs,
        state,
        input.scopeKey,
      );
      if (!added) unmet += want;
    }
    // A thin Scope: a tier whose artists gave nothing (no recent song, the
    // store refused) hands its slots to the other recent tiers, once each,
    // so the batch is not lost for one empty tier. Classic never takes them.
    if (unmet) {
      for (const tier of FIRST_NOTE_FAME_TIERS) {
        if (tier === 'classic' || tried.has(tier) || !registry[tier]?.length)
          continue;
        tried.add(tier);
        await this.collectTier(
          tier,
          unmet,
          registry,
          asked,
          songs,
          state,
          input.scopeKey,
        );
      }
    }
  }

  /**
   * Adds up to `want + 2` artists' songs of one tier to the catalog; returns
   * how many songs it added. Bounded by the tier's artists and the batch's
   * store calls.
   */
  private async collectTier(
    tier: FirstNoteFameTier,
    want: number,
    registry: NonNullable<ReturnType<typeof firstNoteArtistsOf>>,
    asked: ReturnType<typeof askedSongs>,
    songs: FirstNoteCatalogSong[],
    state: StoreCalls,
    scopeKey: string,
  ): Promise<number> {
    const artists = registry[tier] ?? [];
    const floor = FIRST_NOTE_TIER_MIN_YEAR[tier];
    const before = songs.length;
    let artistsTaken = 0;
    for (const artist of this.shuffle(artists)) {
      if (artistsTaken >= want + 2) break;
      let found = this.cached(artist.artistId);
      if (!found) {
        // With no song at all yet, the cap waits: "used up" must be true.
        const capped =
          songs.length > 0 && state.lookups >= MAX_LOOKUPS_PER_BATCH;
        if (state.refused || capped) {
          state.incomplete = true;
          continue;
        }
        state.lookups += storeIdsOf(artist).length;
        try {
          found = await this.lookup(artist);
        } catch (error) {
          const message =
            error instanceof Error ? error.message : String(error);
          this.logger.warn(
            `song catalog: ${artist.itunesName} unavailable (${message})`,
          );
          state.incomplete = true;
          if (STORE_REFUSED.test(message)) state.refused = true;
          continue;
        }
      }
      const usable = found
        .filter(
          (track) =>
            floor === null ||
            (track.releaseYear !== undefined && track.releaseYear >= floor),
        )
        .filter((track) => !asked({ ...track, titles: [track.trackName] }))
        .filter(
          (track) =>
            !this.isRefused({
              ...track,
              titles: [track.trackName],
              singers: [artist.nameAr, artist.name, track.artistName],
            }),
        )
        // A pinned song is asked as its pin, in the one Scope that pins it.
        .filter(
          (track) =>
            reservedSongOwner(
              {
                trackId: track.trackId,
                artistId: track.artistId,
                trackName: track.trackName,
              },
              null,
              this.pinnedSongs,
            ) === null,
        )
        .slice(0, SONGS_PER_ARTIST);
      if (!usable.length) continue;
      artistsTaken += 1;
      for (const track of usable) {
        songs.push({
          id: `S${String(songs.length + 1).padStart(2, '0')}`,
          tier,
          artist,
          track,
          ...latinSingerOf(scopeKey, artist),
        });
      }
    }
    return songs.length - before;
  }

  /**
   * The pinned songs of a batch, fame by fame, read from the store by id in
   * one call. A pin the store no longer carries is skipped and logged. Once
   * a fame runs short, its slots take the pins left of the other.
   */
  private async buildFromPins(
    input: {
      scopeKey: string;
      count: number;
      variantKeys: readonly (string | undefined)[];
      usedEntityIds?: readonly string[];
      songUses?: ReadonlyMap<string, number>;
      singerUses?: (trackId: number) => number;
    },
    scope: FirstNoteSongScope,
  ): Promise<FirstNoteSongCatalog> {
    const open = unusedPins(input.scopeKey, scope, input.usedEntityIds ?? []);
    const unused = open.filter((song) => song.sourced === undefined);
    const needed: Partial<Record<FirstNoteSongFame, number>> = {};
    let untiered = 0;
    for (let ordinal = 0; ordinal < input.count; ordinal += 1) {
      const fame = firstNoteSongFameOfVariant(input.variantKeys[ordinal]);
      if (fame) needed[fame] = (needed[fame] ?? 0) + 1;
      else untiered += 1;
    }
    for (const fame of FIRST_NOTE_SONG_FAMES) {
      needed[fame] = (needed[fame] ?? 0) + untiered;
    }
    const tasteful = this.orderOf(input.scopeKey);
    const chosen: FirstNotePinnedSong[] = [];
    /** The least heard singers first (owner, 2027-01-01), then as given. */
    const leastHeard = (songs: readonly FirstNotePinnedSong[]) => {
      const met = new Map<number, number>();
      for (const { artist } of chosen)
        met.set(artist.artistId, (met.get(artist.artistId) ?? 0) + 1);
      return songs
        .map((song) => {
          const before = met.get(song.artist.artistId) ?? 0;
          met.set(song.artist.artistId, before + 1);
          return {
            song,
            round: (input.singerUses?.(song.trackId) ?? 0) + before,
          };
        })
        .sort((a, b) => a.round - b.round)
        .map(({ song }) => song);
    };
    const ordered = (songs: readonly FirstNotePinnedSong[]) =>
      input.singerUses ? leastHeard(tasteful(songs)) : tasteful(songs);
    for (const fame of FIRST_NOTE_SONG_FAMES) {
      const want = needed[fame] ?? 0;
      if (!want) continue;
      chosen.push(
        ...ordered(unused.filter((song) => song.fame === fame)).slice(
          0,
          want + PINNED_SPARE_PER_FAME,
        ),
      );
    }
    if (chosen.length < input.count) {
      const rest = unused.filter((song) => !chosen.includes(song));
      chosen.push(...ordered(rest).slice(0, input.count - chosen.length));
    }
    if (chosen.length < input.count) {
      // Then the songs the engine found: those in no question yet, the best
      // known first, and a second of one singer once every singer has one.
      const uses = (song: FirstNotePinnedSong) =>
        input.songUses?.get(String(song.trackId)) ?? 0;
      const found = open
        .filter((song) => song.sourced !== undefined)
        .sort((a, b) => b.sourced! - a.sourced!);
      chosen.push(
        ...(input.singerUses
          ? leastHeard([...found].sort((a, b) => uses(a) - uses(b)))
          : singersFirst(found).sort((a, b) => uses(a) - uses(b))
        ).slice(0, input.count - chosen.length),
      );
    }
    if (!chosen.length) return { songs: [] };
    const { tracks, storeRefused } = await this.lookupPinned(
      chosen.map((song) => song.trackId),
    );
    const songs: FirstNoteCatalogSong[] = [];
    for (const pin of chosen) {
      const track = tracks.get(pin.trackId);
      if (!track || !storeIdsOf(pin.artist).includes(track.artistId)) {
        this.logger.warn(
          `song catalog: pinned ${pin.key} (${pin.trackId}) not in the store under ${pin.artist.itunesName}`,
        );
        continue;
      }
      songs.push({
        id: `S${String(songs.length + 1).padStart(2, '0')}`,
        tier: 'classic',
        artist: pin.artist,
        track,
        ...latinSingerOf(input.scopeKey, pin.artist),
        pinned: pin,
      });
    }
    return { songs, ...(storeRefused ? { storeRefused } : {}) };
  }

  private async lookupPinned(
    trackIds: readonly number[],
  ): Promise<{ tracks: Map<number, ArtistSong>; storeRefused: boolean }> {
    const found = new Map<number, ArtistSong>();
    const missing: number[] = [];
    for (const id of trackIds) {
      const hit = this.trackCache.get(id);
      if (hit && this.now() - hit.at <= this.cacheTtlMs)
        found.set(id, hit.song);
      else missing.push(id);
    }
    if (!missing.length) return { tracks: found, storeRefused: false };
    if (!this.store.lookupTracks) {
      this.logger.warn('song catalog: the store cannot look tracks up by id');
      return { tracks: found, storeRefused: true };
    }
    const wait = this.lastCallAt + this.spacingMs - this.now();
    if (this.lastCallAt && wait > 0) await this.sleep(wait);
    this.lastCallAt = this.now();
    try {
      for (const song of await this.store.lookupTracks(missing)) {
        this.trackCache.set(song.trackId, { at: this.now(), song });
        found.set(song.trackId, song);
      }
    } catch (error) {
      this.logger.warn(
        `song catalog: track lookup failed (${error instanceof Error ? error.message : String(error)})`,
      );
      return { tracks: found, storeRefused: true };
    }
    return { tracks: found, storeRefused: false };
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
      // A slot that names no tier is never spent on a classic: classics
      // live in «زمن الطيبين», and a country Scope asks one only when the
      // planner draws its rare classic template (owner, 2026-12-10).
      const recent = FIRST_NOTE_FAME_TIERS.filter(
        (tier) => tier !== 'classic' && registry[tier]?.length,
      );
      const tiers = recent.length
        ? recent
        : FIRST_NOTE_FAME_TIERS.filter((tier) => registry[tier]?.length);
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

  /**
   * The artist's songs under its main store id, then under each other id of
   * the same singer, one title once. A second id that fails is skipped: the
   * main id's songs still serve.
   */
  private async lookup(artist: FirstNoteArtist): Promise<ArtistSong[]> {
    const identities = [
      { artistId: artist.artistId, name: artist.itunesName },
      ...(artist.alsoCreditedAs ?? []).map((alias) => ({
        artistId: alias.artistId,
        name: alias.itunesName,
      })),
    ];
    const songs: ArtistSong[] = [];
    const titles = new Set<string>();
    for (const [index, identity] of identities.entries()) {
      const wait = this.lastCallAt + this.spacingMs - this.now();
      if (this.lastCallAt && wait > 0) await this.sleep(wait);
      this.lastCallAt = this.now();
      let found: ArtistSong[];
      try {
        found = await this.store.listArtistSongs(identity, { limit: 25 });
      } catch (error) {
        if (index === 0) throw error;
        this.logger.warn(
          `song catalog: ${identity.name} (${identity.artistId}) unavailable (${error instanceof Error ? error.message : String(error)})`,
        );
        continue;
      }
      for (const song of found) {
        const key = songTitleKey(song.trackName);
        if (key && titles.has(key)) continue;
        if (key) titles.add(key);
        songs.push(song);
      }
    }
    this.cache.set(artist.artistId, { at: this.now(), songs });
    return songs;
  }

  /**
   * How a batch orders a Scope's unused pins: a singer once before any twice,
   * and in each round the songs the owner is likely to enjoy first.
   */
  private orderOf(
    scopeKey: string,
  ): (songs: readonly FirstNotePinnedSong[]) => FirstNotePinnedSong[] {
    const decided = this.decidedSongs();
    if (!decided.length) return (songs) => singersFirst(this.shuffle(songs));
    const score = songTaste(decided);
    const fameOf = new Map(
      decided
        .filter((song) => song.scopeKey === scopeKey)
        .map((song) => [song.trackId, song.fame]),
    );
    return (songs) => {
      const best = this.shuffle(songs)
        .map((song) => ({
          song,
          score: score({
            scopeKey,
            artistId: song.artist.artistId,
            year: song.originalYear?.year ?? null,
            fame: fameOf.get(song.trackId) ?? { source: 'owner-list' },
          }),
        }))
        .sort((a, b) => b.score - a.score)
        .map(({ song }) => song);
      return weaveByTaste(singerRounds(best), this.random);
    };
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

/**
 * Whether the store may add songs to a Scope. Not where the pins carry an era
 * cut («زمن الطيبين»): the store dates a classic by its reissue, so nothing
 * there says whether a song belongs.
 */
export const takesStoreSongs = (
  pinned: Pick<FirstNoteSongScope, 'maxOriginalYear'> | null,
): boolean => pinned?.maxOriginalYear === undefined;

const latinSingerOf = (
  scopeKey: string,
  artist: FirstNoteArtist,
): Pick<FirstNoteCatalogSong, 'latinSinger'> =>
  showsLatinSingers(scopeKey) ? { latinSinger: artist.name } : {};

/**
 * Pins in the order a batch spends them (owner, 2026-12-15): one song of each
 * singer, then each singer's second, and so on. A singer repeats only once
 * every singer has a song, and no song twice.
 */
export const singersFirst = <T extends Pick<FirstNotePinnedSong, 'artist'>>(
  songs: readonly T[],
): T[] => singerRounds(songs).flat();

/** Every singer's first song, then every singer's second, and so on. */
function singerRounds<T extends Pick<FirstNotePinnedSong, 'artist'>>(
  songs: readonly T[],
): T[][] {
  const rounds: T[][] = [];
  const taken = new Map<number, number>();
  for (const song of songs) {
    const round = taken.get(song.artist.artistId) ?? 0;
    taken.set(song.artist.artistId, round + 1);
    (rounds[round] ??= []).push(song);
  }
  return rounds;
}

/** The catalog as the model reads it, grouped by tier. */
export function formatFirstNoteSongCatalog(
  catalog: FirstNoteSongCatalog | null | undefined,
): string {
  if (!catalog?.songs.length) return '';
  if (catalog.songs.some((song) => song.pinned)) {
    return [formatPinnedSongCatalog(catalog), formatStoreTopUp(catalog)]
      .filter(Boolean)
      .join('\n');
  }
  const lines: string[] = [
    '## SONG CATALOG (id | artist | store title | album | year)',
    "Every song comes from this list: put its id in songId. Never a song that is not listed, and never one id twice. Pick from the tier the slot's Direction names. The store writes Arabic titles in Latin letters: write the title in Arabic as fans write it in songTitleAr. Within a tier, prefer the songs a follower of this Scope knows best; skip any you do not recognise.",
  ];
  const listed = new Set(catalog.songs.map((song) => song.tier));
  if (
    FIRST_NOTE_FAME_TIERS.some(
      (tier) => tier !== 'classic' && !listed.has(tier),
    )
  ) {
    lines.push(
      "This Scope's list is thin: a slot whose tier has no list here takes a song from a tier that is listed, never a CLASSIC, the best known first.",
    );
  }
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

/**
 * A pinned catalog as the model reads it: the Arabic title is given, so the
 * model writes no title of its own, and there is no store year or album to
 * offer as a clue (both are a reissue's).
 */
function formatPinnedSongCatalog(catalog: FirstNoteSongCatalog): string {
  const lines: string[] = [
    '## SONG CATALOG (id | singer | title | country | era)',
    "Every song comes from this list: put its id in songId. Never a song that is not listed, never one id twice. One song per singer first: a second song of a singer only once every singer listed for the slot's fame has one in the batch. Pick from the fame the slot's Direction names. The title is given: copy it into songTitleAr and add other names fans use to acceptedAnswers.",
    'Clues here: artist (the engine writes the singer), era (only for a song whose era is listed; the engine writes the decade), other (the country and colour of the song, e.g. «طرب كويتي»). Never the year, never an album.',
  ];
  for (const fame of FIRST_NOTE_SONG_FAMES) {
    const songs = catalog.songs.filter((song) => song.pinned?.fame === fame);
    if (!songs.length) continue;
    lines.push(`### ${FIRST_NOTE_SONG_FAME_LABELS[fame]}`);
    for (const song of songs) {
      const pin = song.pinned!;
      lines.push(
        [
          song.id,
          `${pin.artist.nameAr} (${pin.artist.itunesName})`,
          [pin.titleAr, ...(pin.alternates ?? [])].join(' / '),
          pin.countryAr,
          decadeLabelAr(pin.originalYear?.year) ?? '',
        ].join(' | '),
      );
    }
  }
  return lines.join('\n');
}

/** The store songs that fill the slots the pins of a batch cannot. */
function formatStoreTopUp(catalog: FirstNoteSongCatalog): string {
  const songs = catalog.songs.filter((song) => !song.pinned);
  if (!songs.length) return '';
  return [
    '### STORE SONGS (id | singer | store title | year)',
    "Only for the slots left once every song above is in the batch, whatever fame or tier the slot's Direction names. Songs of this Scope's own singers, as the store lists them, in Latin letters: write the title in Arabic as fans write it in songTitleAr. One song per singer, the best known first; skip any you do not recognise. Clue: artist, or other.",
    ...songs.map((song) =>
      [
        song.id,
        `${song.artist.nameAr} (${song.artist.itunesName})`,
        song.track.trackName,
        song.track.releaseYear ?? '',
      ].join(' | '),
    ),
  ].join('\n');
}
