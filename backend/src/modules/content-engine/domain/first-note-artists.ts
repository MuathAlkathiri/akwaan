import { FIRST_NOTE_ARTIST_REGISTRY } from './first-note-artists.data';

/**
 * من أول نغمة songs come from artists the owner chose per Scope (2026-12-08),
 * in four fame tiers. The model picks the song from what the store holds for
 * these artists; it never names a song from memory, which is how the first
 * batches came back with invented titles, wrong years and the wrong clips.
 */
export const FIRST_NOTE_FAME_TIERS = [
  'trend',
  'famous',
  'mid',
  'classic',
] as const;
export type FirstNoteFameTier = (typeof FIRST_NOTE_FAME_TIERS)[number];

export interface FirstNoteArtist {
  /** The owner's Latin name for the artist. */
  name: string;
  nameAr: string;
  /** How the store credits the artist; searched by this name. */
  itunesName: string;
  /** The store's artist id: a song is the artist's only under this id. */
  artistId: number;
}

export type FirstNoteArtistTiers = Readonly<
  Partial<Record<FirstNoteFameTier, readonly FirstNoteArtist[]>>
>;

/** The song-opening template a planner slot carries → its fame tier. */
export const FIRST_NOTE_TIER_OF_VARIANT: Readonly<
  Record<string, FirstNoteFameTier>
> = {
  trend: 'trend',
  'big-hit': 'famous',
  'mid-fame': 'mid',
  classic: 'classic',
};

/**
 * The oldest release year a store track of each tier may carry. Classic has
 * none: an iconic old song is the point of the tier, and the store's date for
 * one is usually a reissue's anyway.
 */
export const FIRST_NOTE_TIER_MIN_YEAR: Readonly<
  Record<FirstNoteFameTier, number | null>
> = {
  trend: 2024,
  famous: 2015,
  mid: 2015,
  classic: null,
};

/** How a tier is named to the model and in the catalog headings. */
export const FIRST_NOTE_TIER_LABELS: Readonly<
  Record<FirstNoteFameTier, string>
> = {
  trend: 'TREND',
  famous: 'BIG HIT',
  mid: 'MID FAME',
  classic: 'CLASSIC',
};

export function firstNoteArtistsOf(
  scopeKey: string,
): FirstNoteArtistTiers | null {
  return FIRST_NOTE_ARTIST_REGISTRY[scopeKey] ?? null;
}

export function firstNoteTierOfVariant(
  variantKey: string | undefined,
): FirstNoteFameTier | null {
  return variantKey ? (FIRST_NOTE_TIER_OF_VARIANT[variantKey] ?? null) : null;
}
