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
  /**
   * Other store ids of the same singer that hold songs the main id lacks
   * (the store files طلال مداح under two ids: «Talal Maddah» and «Talal
   * Madaah»). Each is searched by its own credit name, and a song under any
   * of them is the artist's.
   */
  alsoCreditedAs?: readonly { artistId: number; itunesName: string }[];
}

/** Every store id a song of this artist may sit under. */
export function storeIdsOf(
  artist: Pick<FirstNoteArtist, 'artistId' | 'alsoCreditedAs'>,
): number[] {
  return [
    artist.artistId,
    ...(artist.alsoCreditedAs ?? []).map((alias) => alias.artistId),
  ];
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

/**
 * The fewest recent (non-classic) artists a Scope needs before its من أول
 * نغمة and «كم مدة الأغنية؟» draw from the registry. Below it every question
 * would be the same one or two singers: the Scope is treated as having no
 * registry at all (maghreb, 2026-12-10: DYSTINCT and Warda only).
 */
export const FIRST_NOTE_MIN_RECENT_ARTISTS = 4;

/** How many artists a Scope has outside the classic tier. */
export function recentArtistCount(tiers: FirstNoteArtistTiers): number {
  return (['trend', 'famous', 'mid'] as const).reduce(
    (sum, tier) => sum + (tiers[tier]?.length ?? 0),
    0,
  );
}

export function firstNoteArtistsOf(
  scopeKey: string,
  registry: Readonly<
    Record<string, FirstNoteArtistTiers>
  > = FIRST_NOTE_ARTIST_REGISTRY,
): FirstNoteArtistTiers | null {
  const tiers = registry[scopeKey];
  if (!tiers || recentArtistCount(tiers) < FIRST_NOTE_MIN_RECENT_ARTISTS)
    return null;
  return tiers;
}

export function firstNoteTierOfVariant(
  variantKey: string | undefined,
): FirstNoteFameTier | null {
  return variantKey ? (FIRST_NOTE_TIER_OF_VARIANT[variantKey] ?? null) : null;
}
