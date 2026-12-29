import { storeIdsOf, type FirstNoteArtist } from './first-note-artists';
import { FIRST_NOTE_SONG_REGISTRY } from './first-note-songs.data';

/**
 * Song-level من أول نغمة registries (Scope «زمن الطيبين», 2026-12-10).
 *
 * The artist registry (`first-note-artists.ts`) hands the model an artist's
 * top store tracks. That fails for the classics: the store ranks reissues and
 * compilations first, keeps a song under several recordings (studio, live,
 * «Belly Dance»), and dates them by the reissue. A Scope listed here names
 * each song itself, pinned to the one recording a person listened to, and
 * the batch's catalog is built from those pins only.
 */

/** The fame of a pinned song (owner default 2026-12-10: two icons to one). */
export const FIRST_NOTE_SONG_FAMES = ['icon', 'known'] as const;
export type FirstNoteSongFame = (typeof FIRST_NOTE_SONG_FAMES)[number];

export const FIRST_NOTE_SONG_FAME_LABELS: Readonly<
  Record<FirstNoteSongFame, string>
> = {
  icon: 'ICON (أيقونة)',
  known: 'KNOWN (سمّيعة)',
};

/**
 * The song-opening template a slot carries → the fame it asks for. Two icon
 * templates and one known template: the planner rotates templates, so a
 * batch comes out two icons to one known without a quota of its own.
 */
export const FIRST_NOTE_SONG_FAME_OF_VARIANT: Readonly<
  Record<string, FirstNoteSongFame>
> = {
  'icon-artist': 'icon',
  'icon-era': 'icon',
  'known-artist': 'known',
  // «سبيستون»: the genre clue where no voice is verified (owner, 2026-12-11).
  'icon-genre': 'icon',
  'known-genre': 'known',
};

export interface FirstNoteOriginalYear {
  year: number;
  /** Where the year comes from. Never the music store: its date is a reissue's. */
  source: string;
}

export interface FirstNotePinnedSong {
  /** Stable key, `<artist>/<title>` in kebab-case. */
  key: string;
  artist: FirstNoteArtist;
  /** The store recording a person listened to: the singer's own, studio or radio. */
  trackId: number;
  /** The title as fans write it in Arabic. Leads the accepted answers. */
  titleAr: string;
  /** The title as the store writes it. */
  titleStore: string;
  /** Other names the song goes by (أبعاد = ليلة ليلة). */
  alternates?: readonly string[];
  fame: FirstNoteSongFame;
  /** The singer's country, in Arabic. */
  countryAr: string;
  originalYear?: FirstNoteOriginalYear;
  /**
   * One credited singer. A heritage song sung by several is still fine to
   * hear here (the answer is the title), but never in a who-sang-it family.
   */
  singleSinger: boolean;
  /**
   * Approved in the song library, not pinned in code. Its hint is always the
   * singer or its sourced era: no clue or answer of it is the model's.
   */
  fromLibrary?: boolean;
  /** Found by the engine, with how well known it is: asked after the rest. */
  sourced?: number;
}

export interface FirstNoteSongScope {
  /** The era cut: no song whose original release is later than this. */
  maxOriginalYear?: number;
  songs: readonly FirstNotePinnedSong[];
}

export type FirstNoteSongRegistry = Readonly<
  Record<string, FirstNoteSongScope>
>;

export function firstNoteSongsOf(
  scopeKey: string,
  registry: FirstNoteSongRegistry = FIRST_NOTE_SONG_REGISTRY,
): FirstNoteSongScope | null {
  const scope = registry[scopeKey];
  return scope?.songs.length ? scope : null;
}

export function firstNoteSongFameOfVariant(
  variantKey: string | undefined,
): FirstNoteSongFame | null {
  return variantKey
    ? (FIRST_NOTE_SONG_FAME_OF_VARIANT[variantKey] ?? null)
    : null;
}

/**
 * A title reduced to what tells two songs apart: case, Arabic letter forms,
 * diacritics, a bracketed or dashed suffix («El Toba - Studio»), a leading
 * article and punctuation are folded away. «El Toba», «Toba» and «التوبة»
 * stay distinct from each other only by script.
 */
export function songTitleKey(title: string | undefined): string {
  return (title ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ًͯ-ٰٟ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\([^)]*\)|\[[^\]]*\]/g, '')
    .replace(/\s+[-–—]\s+.*$/, '')
    .trim()
    .replace(/^(el|al|il|l')[\s-]+/, '')
    .replace(/^ال/, '')
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

/** Every title key a pinned song answers to. */
export function pinnedSongTitleKeys(song: FirstNotePinnedSong): string[] {
  return [song.titleStore, song.titleAr, ...(song.alternates ?? [])]
    .map(songTitleKey)
    .filter(Boolean);
}

/**
 * The Scope that owns a song another Scope's catalog is about to offer, or
 * null; with no asking Scope, whichever Scope pins it. A song lives in one
 * Scope only: matched by the store track, or by the
 * artist and any of the song's titles, so another recording of the same song
 * (a reissue, a second album) is caught too.
 */
export function reservedSongOwner(
  song: { trackId?: number; artistId: number; trackName: string },
  askingScopeKey: string | null,
  registry: FirstNoteSongRegistry = FIRST_NOTE_SONG_REGISTRY,
): string | null {
  const key = songTitleKey(song.trackName);
  for (const [scopeKey, scope] of Object.entries(registry)) {
    if (scopeKey === askingScopeKey) continue;
    for (const pinned of scope.songs) {
      if (song.trackId !== undefined && pinned.trackId === song.trackId)
        return scopeKey;
      if (
        key &&
        storeIdsOf(pinned.artist).includes(song.artistId) &&
        pinnedSongTitleKeys(pinned).includes(key)
      )
        return scopeKey;
    }
  }
  return null;
}

/**
 * Two pinned songs of one title by two singers («غزالي»: سعد لمجرد, and
 * DYSTINCT), by the entity ids of their items. The title is the answer of
 * both, but each is its own song with its own singer hint. Only the registry
 * can say so: another recording of a pinned song stays the same song.
 */
export function arePinnedNamesakes(
  a: unknown,
  b: unknown,
  registry: FirstNoteSongRegistry = FIRST_NOTE_SONG_REGISTRY,
): boolean {
  if (a === b) return false;
  const songs = Object.values(registry).flatMap((scope) => scope.songs);
  const pinOf = (entityId: unknown) =>
    songs.find((song) => `itunes:track:${song.trackId}` === entityId);
  const left = pinOf(a);
  const right = pinOf(b);
  return Boolean(
    left && right && left.artist.artistId !== right.artist.artistId,
  );
}

const ARABIC = /[؀-ۿ]/;
const KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Everything wrong with a registry, one line each; empty when it is sound.
 * Run by the spec over the shipped registry, so a Data fill that breaks a
 * rule fails the build instead of a batch.
 */
/**
 * Scopes whose songs players know by their own, non-Arabic title: «الأغاني
 * الأجنبية» says «Blinding Lights» and «Hello», never a transliteration. Their
 * `titleAr` is still required, as the title players type; it need not be
 * written in Arabic letters.
 */
export const LATIN_TITLE_SCOPES: ReadonlySet<string> = new Set([
  'international-music',
]);

export function validateFirstNoteSongRegistry(
  registry: FirstNoteSongRegistry,
): string[] {
  const issues: string[] = [];
  const keys = new Set<string>();
  const tracks = new Map<number, string>();
  const titles = new Map<string, string>();
  for (const [scopeKey, scope] of Object.entries(registry)) {
    const cut = scope.maxOriginalYear;
    if (cut !== undefined && !Number.isInteger(cut))
      issues.push(`${scopeKey}: maxOriginalYear must be a whole year`);
    for (const song of scope.songs) {
      const at = `${scopeKey}/${song.key}`;
      if (!KEY_PATTERN.test(song.key))
        issues.push(`${at}: key must be <artist>/<title> in kebab-case`);
      if (keys.has(song.key)) issues.push(`${at}: key used twice`);
      keys.add(song.key);
      if (!Number.isInteger(song.trackId) || song.trackId <= 0)
        issues.push(`${at}: trackId must be a store track id`);
      const trackOwner = tracks.get(song.trackId);
      if (trackOwner)
        issues.push(
          `${at}: track ${song.trackId} already pinned by ${trackOwner}`,
        );
      tracks.set(song.trackId, at);
      if (!Number.isInteger(song.artist.artistId) || song.artist.artistId <= 0)
        issues.push(`${at}: artistId must be a store artist id`);
      if (!ARABIC.test(song.artist.nameAr))
        issues.push(`${at}: artist nameAr must be Arabic`);
      if (!song.artist.itunesName.trim())
        issues.push(`${at}: artist itunesName is empty`);
      if (LATIN_TITLE_SCOPES.has(scopeKey)) {
        if (!song.titleAr?.trim()) issues.push(`${at}: titleAr is empty`);
      } else if (!ARABIC.test(song.titleAr))
        issues.push(`${at}: titleAr must be Arabic`);
      if (!song.titleStore.trim()) issues.push(`${at}: titleStore is empty`);
      if (!(FIRST_NOTE_SONG_FAMES as readonly string[]).includes(song.fame))
        issues.push(
          `${at}: fame must be one of ${FIRST_NOTE_SONG_FAMES.join(', ')}`,
        );
      if (!ARABIC.test(song.countryAr))
        issues.push(`${at}: countryAr must be Arabic`);
      if (song.originalYear) {
        const { year, source } = song.originalYear;
        if (!Number.isInteger(year) || year < 1900)
          issues.push(`${at}: originalYear must be a whole year`);
        if (!source?.trim())
          issues.push(`${at}: originalYear needs its source`);
        else if (/itunes|apple|music store|المتجر/i.test(source))
          issues.push(`${at}: originalYear may not come from the music store`);
        if (cut !== undefined && year > cut)
          issues.push(`${at}: released ${year}, after the era cut ${cut}`);
      }
      // A song lives in one Scope: no two pins of one artist share a title.
      for (const title of pinnedSongTitleKeys(song)) {
        const id = `${song.artist.artistId}:${title}`;
        const owner = titles.get(id);
        if (owner && owner !== at)
          issues.push(`${at}: same song as ${owner} («${title}»)`);
        titles.set(id, at);
      }
    }
  }
  return issues;
}

const DECADES_AR: Readonly<Record<number, string>> = {
  1920: 'العشرينات',
  1930: 'الثلاثينات',
  1940: 'الأربعينات',
  1950: 'الخمسينات',
  1960: 'الستينات',
  1970: 'السبعينات',
  1980: 'الثمانينات',
  1990: 'التسعينات',
};

/** «الستينات» for 1966; undefined outside the classic decades. */
export function decadeLabelAr(year: number | undefined): string | undefined {
  if (year === undefined || !Number.isInteger(year)) return undefined;
  return DECADES_AR[Math.floor(year / 10) * 10];
}
