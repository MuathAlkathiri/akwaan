import {
  firstNoteArtistsOf,
  storeIdsOf,
  type FirstNoteArtist,
  type FirstNoteFameTier,
} from './first-note-artists';
import type { FirstNoteSongRegistry } from './first-note-songs';
import { CHECKED_SINGERS } from './song-source-singers.data';
import { foldedTitle, sameSongTitle } from './song-title-match';

/**
 * How the engine finds songs by itself (owner, 2026-12-29: no ceiling on the
 * songs). Each way is a recipe in `SONG_SOURCE_RECIPES`, read in order, best
 * known songs first. A new one that reads a site already read is an entry
 * there and nothing else; no question family knows where a song came from.
 */
export const SONG_SOURCE_READERS = [
  /** Songs that stayed long in the Saudi chart, by the Scope's singers. */
  'chart',
  /** Each singer's songs as the store ranks them, a few of each in turn. */
  'catalogue',
  /** The same, kept only with enough views on YouTube. */
  'catalogue-by-views',
  /** Singers who are often in the chart and on no list: proposals only. */
  'chart-newcomers',
] as const;

/** The Scopes a singer can belong to. */
export const MUSIC_SCOPES = [
  'saudi-music',
  'gulf-music',
  'iraqi-music',
  'egyptian-music',
  'levantine-music',
  'maghreb-music',
  'international-music',
  'sheilat',
  'zaman-al-tayyibin',
] as const;

export interface SongSourceRecipe {
  key: string;
  nameAr: string;
  reader: (typeof SONG_SOURCE_READERS)[number];
  /** Absent: every Scope that has singers. */
  scopeKeys?: readonly string[];
  /** Whose songs: today's singers, or those of the old days. */
  singers: 'today' | 'classic';
  /** chart: days in the Saudi chart. */
  minDays?: number;
  /** catalogue: songs of a singer in each turn, and how deep it ever goes. */
  perTurn?: number;
  maxDepth?: number;
  /** catalogue-by-views. */
  minViews?: number;
  /** chart-newcomers: long-running songs of one singer, and singers a refill. */
  minSongs?: number;
  perRefill?: number;
}

export const SONG_SOURCE_RECIPES: readonly SongSourceRecipe[] = [
  {
    key: 'saudi-chart',
    nameAr: 'القائمة السعودية',
    reader: 'chart',
    singers: 'today',
    minDays: 30,
  },
  {
    key: 'known-songs',
    nameAr: 'الأغاني المعروفة لكل فنان',
    reader: 'catalogue',
    singers: 'today',
    perTurn: 3,
    maxDepth: 40,
  },
  {
    key: 'classics',
    nameAr: 'الأغاني القديمة المشهورة',
    reader: 'catalogue-by-views',
    scopeKeys: [
      'zaman-al-tayyibin',
      'saudi-music',
      'gulf-music',
      'egyptian-music',
      'levantine-music',
      'iraqi-music',
      'maghreb-music',
    ],
    singers: 'classic',
    perTurn: 3,
    maxDepth: 40,
    // Of one upload. The views of an old song are spread over many: on
    // 2026-12-29 «لو خيروني» had 3 million on its best one.
    minViews: 1_000_000,
  },
  {
    key: 'new-singers',
    nameAr: 'فنانين جدد في القائمة السعودية',
    reader: 'chart-newcomers',
    singers: 'today',
    minDays: 30,
    minSongs: 3,
    perRefill: 3,
  },
];

export const songSourcesOf = (
  scopeKey: string,
  recipes: readonly SongSourceRecipe[] = SONG_SOURCE_RECIPES,
): SongSourceRecipe[] =>
  recipes.filter(({ scopeKeys }) => scopeKeys?.includes(scopeKey) ?? true);

/** Why a song counts as known; kept with it. */
export type SongFame =
  | { source: 'saudi-chart'; days: number; peak: number }
  | { source: 'owner-list' }
  /** Its place among the singer's songs in the Saudi store, from 1. */
  | { source: 'store-rank'; rank: number }
  | { source: 'youtube-views'; views: number; url: string; readOn: string };

/** How well known, to use the best first: chart, then views, then rank. */
export function songFameScore(fame: SongFame): number {
  switch (fame.source) {
    case 'owner-list':
      return 1;
    case 'saudi-chart':
      return 1 + fame.days / 10_000;
    case 'youtube-views':
      return 0.5 + Math.min(fame.views / 1e9, 0.49);
    case 'store-rank':
      return 0.5 / fame.rank;
  }
}

/** A singer whose songs may be taken, checked by a person for this Scope. */
export interface SongSourceSinger {
  nameAr: string;
  nameLatin: string;
  artistIds: readonly number[];
  /** Every spelling the chart or the store credits. */
  names: readonly string[];
}

const singerOf = (artist: FirstNoteArtist): SongSourceSinger => ({
  nameAr: artist.nameAr,
  nameLatin: artist.name,
  artistIds: storeIdsOf(artist),
  names: [
    artist.name,
    artist.itunesName,
    ...(artist.alsoCreditedAs ?? []).map(({ itunesName }) => itunesName),
  ],
});

const TODAY: readonly FirstNoteFameTier[] = ['trend', 'famous', 'mid'];

/** The Scope's checked singers: the owner's lists, then those confirmed since. */
export function sourceSingersOf(
  scopeKey: string,
  era: 'today' | 'classic',
  pins: FirstNoteSongRegistry,
  confirmed: readonly SongSourceSinger[] = [],
): SongSourceSinger[] {
  const tiers = firstNoteArtistsOf(scopeKey);
  const scope = pins[scopeKey];
  // «زمن الطيبين» has an era cut: everyone pinned there is of the old days.
  const pinnedEra = scope?.maxOriginalYear === undefined ? 'today' : 'classic';
  const pinned = (scope?.songs ?? []).map(({ artist }) => singerOf(artist));
  const listed = (tiersOf: readonly FirstNoteFameTier[]) =>
    tiersOf.flatMap((tier) => (tiers?.[tier] ?? []).map(singerOf));
  const classic = [
    ...listed(['classic']),
    ...(pinnedEra === 'classic' ? pinned : []),
  ];
  const all =
    era === 'classic'
      ? classic
      : [
          ...listed(TODAY),
          ...(CHECKED_SINGERS[scopeKey] ?? []),
          ...confirmed,
          ...(pinnedEra === 'today' ? pinned : []),
        ].filter((singer) => !classic.some((old) => sameSinger(old, singer)));
  const unique: SongSourceSinger[] = [];
  for (const singer of all) {
    const at = unique.findIndex((held) => sameSinger(held, singer));
    if (at < 0) unique.push(singer);
    else
      unique[at] = {
        ...unique[at],
        artistIds: [...new Set([...unique[at].artistIds, ...singer.artistIds])],
        names: [...new Set([...unique[at].names, ...singer.names])],
      };
  }
  return unique;
}

export const singerNameKeys = (
  singer: Pick<SongSourceSinger, 'nameAr' | 'nameLatin' | 'names'>,
): Set<string> =>
  new Set(
    [singer.nameAr, singer.nameLatin, ...singer.names]
      .map(foldedTitle)
      .filter(Boolean),
  );

export function sameSinger(a: SongSourceSinger, b: SongSourceSinger): boolean {
  if (a.artistIds.some((id) => b.artistIds.includes(id))) return true;
  const names = singerNameKeys(a);
  return [...singerNameKeys(b)].some((name) => names.has(name));
}

// --- songs known only as a trend -----------------------------------------

/** The only seconds of a trend song people know. */
export interface SongViralPart {
  /** The clip that went viral, where a person heard it. */
  sourceUrl: string;
  startSeconds: number;
  endSeconds: number;
}

export function viralPartIssue(part: SongViralPart): string | null {
  if (!/^https:\/\/\S+$/.test(part.sourceUrl ?? ''))
    return 'the viral part needs its source link';
  const { startSeconds, endSeconds } = part;
  return Number.isFinite(startSeconds) &&
    startSeconds >= 0 &&
    endSeconds > startSeconds
    ? null
    : 'the viral part must end after it starts';
}

/**
 * Songs nobody knew before a clip of them went round, and still know only by
 * that clip. The owner's own examples (2026-12-29); others are flagged in the
 * library. `singer` tells «غزالي» of إليانا from the other songs of that name.
 */
export const TREND_ONLY_SONGS: ReadonlyArray<{
  titles: readonly string[];
  singer?: readonly string[];
}> = [
  { titles: ['كتكاتي', 'Katkati', 'Kitkati'] },
  { titles: ['كوتو موتو', 'Koto Moto'] },
  { titles: ['غزالي', 'Ghazali'], singer: ['إليانا', 'Elyanna'] },
];

export interface SongNamed {
  trackId?: number | null;
  titles: readonly (string | null | undefined)[];
  singers: readonly (string | null | undefined)[];
}

/** Whether a song is known only as a trend, by its track or title and singer. */
export function trendOnlyCheck(
  flagged: ReadonlyArray<{
    trackId: number;
    titleAr: string | null;
    titleStore: string;
    singerAr: string;
    singerLatin: string;
  }> = [],
): (song: SongNamed) => boolean {
  const known = [
    ...TREND_ONLY_SONGS.map(({ titles, singer }) => ({
      trackId: null as number | null,
      titles,
      singers: singer ?? [],
    })),
    ...flagged.map((song) => ({
      trackId: song.trackId as number | null,
      titles: [song.titleAr, song.titleStore],
      singers: [song.singerAr, song.singerLatin],
    })),
  ];
  const present = (names: readonly (string | null | undefined)[]) =>
    names.filter((name): name is string => Boolean(name?.trim()));
  return (song) =>
    known.some((trend) => {
      if (trend.trackId !== null && trend.trackId === song.trackId) return true;
      const singers = present(trend.singers).map(foldedTitle);
      if (
        singers.length &&
        !present(song.singers).some((credit) =>
          singers.some((name) => foldedTitle(credit).includes(name)),
        )
      )
        return false;
      return present(trend.titles).some((title) =>
        present(song.titles).some((other) => sameSongTitle(title, other)),
      );
    });
}
