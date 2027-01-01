import type { SongLibraryRecord } from './song-library';

/**
 * Which songs the owner is likely to enjoy, from what they accepted and
 * turned down in the song library. It only orders songs; it never refuses
 * one, and one place in four ignores it (`weaveByTaste`), so a singer nobody
 * has judged still gets a turn.
 */
type TasteSong = Pick<
  SongLibraryRecord,
  'scopeKey' | 'artistId' | 'year' | 'fame' | 'status'
>;
export type SongScore = (song: Omit<TasteSong, 'status'>) => number;

/** Decisions a singer is assumed to have before their first one. */
const ASSUMED_DECISIONS = 2;
/** Approved songs a Scope needs before their range says anything. */
const MIN_RANGE_SONGS = 5;
/** Each of days and years: enough to break a tie between singers, no more. */
const RANGE_WEIGHT = 0.02;
export const RANDOM_SONG_EVERY = 4;

const daysOf = ({ fame }: Pick<TasteSong, 'fame'>): number | null =>
  fame.source === 'saudi-chart' ? fame.days : null;

type Range = readonly [number, number];
/** The middle four fifths, so one odd approval does not widen the range. */
const rangeOf = (values: readonly (number | null)[]): Range | null => {
  const known = values
    .filter((value): value is number => value !== null)
    .sort((a, b) => a - b);
  if (known.length < MIN_RANGE_SONGS) return null;
  const edge = Math.floor(known.length / 10);
  return [known[edge], known[known.length - 1 - edge]];
};
const fit = (value: number | null, range: Range | null | undefined): number =>
  value === null || !range
    ? 0.5
    : Number(value >= range[0] && value <= range[1]);

export function songTaste(songs: readonly TasteSong[]): SongScore {
  const decided = songs.filter(
    ({ status }) => status === 'approved' || status === 'rejected',
  );
  const approved = decided.filter(({ status }) => status === 'approved');
  const usual = decided.length ? approved.length / decided.length : 0.5;

  const singers = new Map<number, { approved: number; decided: number }>();
  for (const { artistId, status } of decided) {
    const singer = singers.get(artistId) ?? { approved: 0, decided: 0 };
    singer.decided += 1;
    if (status === 'approved') singer.approved += 1;
    singers.set(artistId, singer);
  }
  const ranges = new Map(
    [...new Set(approved.map(({ scopeKey }) => scopeKey))].map((scopeKey) => {
      const own = approved.filter((song) => song.scopeKey === scopeKey);
      return [
        scopeKey,
        {
          days: rangeOf(own.map(daysOf)),
          years: rangeOf(own.map(({ year }) => year)),
        },
      ] as const;
    }),
  );

  return (song) => {
    const singer = singers.get(song.artistId) ?? { approved: 0, decided: 0 };
    const range = ranges.get(song.scopeKey);
    return (
      (singer.approved + ASSUMED_DECISIONS * usual) /
        (singer.decided + ASSUMED_DECISIONS) +
      RANGE_WEIGHT *
        (fit(daysOf(song), range?.days) + fit(song.year, range?.years))
    );
  };
}

/**
 * Each round (best first) in order, with every fourth place of the whole list
 * drawn at random from what is left of its round.
 */
export function weaveByTaste<T>(
  rounds: readonly (readonly T[])[],
  random: () => number,
): T[] {
  const ordered: T[] = [];
  for (const round of rounds) {
    const left = [...round];
    while (left.length) {
      const drawn =
        ordered.length % RANDOM_SONG_EVERY === RANDOM_SONG_EVERY - 1
          ? Math.floor(random() * left.length)
          : 0;
      ordered.push(...left.splice(drawn, 1));
    }
  }
  return ordered;
}
