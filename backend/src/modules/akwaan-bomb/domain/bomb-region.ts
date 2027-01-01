/**
 * The regions the bombs go round. «western» stands for two regions together on
 * purpose: neither holy city is ever named beside a bomb.
 */
export const BOMB_REGIONS = [
  'riyadh',
  'western',
  'eastern',
  'qassim',
  'hail',
  'tabuk',
  'jawf',
  'northern-borders',
  'bahah',
  'asir',
  'jazan',
  'najran',
] as const;
export type BombRegion = (typeof BOMB_REGIONS)[number];

/** Where somebody says they are. Outside counts in the day, in no region. */
export const BOMB_PLACES = [...BOMB_REGIONS, 'outside'] as const;
export type BombPlace = (typeof BOMB_PLACES)[number];

/** A region enters the day's table after this many turns. */
export const BOMB_REGION_TURNS = 20;

/** One day's turns, by region: how many survived, and how many did not. */
export type RegionTurns = {
  [region in BombRegion]?: { right?: number; blew?: number };
};

export interface RegionRow {
  key: BombRegion;
  place: number | null;
  /** The share that survived, a whole percentage. */
  rate: number;
  turns: number;
  blewUp: number;
  /** How many turns are missing before it has a place. */
  needed: number;
}

export interface RegionPlace {
  key: BombRegion;
  place: number;
  moved: 'up' | 'down' | 'same';
}

export const regionOf = (place?: BombPlace | null): BombRegion | null =>
  !place || place === 'outside' ? null : place;

/** All twelve: those with a place first, the strongest on top. */
export function regionTable(turns: RegionTurns): RegionRow[] {
  const rows = BOMB_REGIONS.map((key) => {
    const { right = 0, blew = 0 } = turns[key] ?? {};
    const all = right + blew;
    return { key, blew, all, share: all ? right / all : 0 };
  });
  const inside = rows
    .filter(({ all }) => all >= BOMB_REGION_TURNS)
    .sort((a, b) => b.share - a.share || b.all - a.all);
  const outside = rows
    .filter(({ all }) => all < BOMB_REGION_TURNS)
    .sort((a, b) => b.all - a.all);
  return [...inside, ...outside].map(({ key, blew, all, share }, index) => ({
    key,
    place: index < inside.length ? index + 1 : null,
    rate: Math.round(share * 100),
    turns: all,
    blewUp: blew,
    needed: Math.max(0, BOMB_REGION_TURNS - all),
  }));
}

const placeOf = (turns: RegionTurns, key: BombRegion) =>
  regionTable(turns).find((row) => row.key === key)?.place ?? null;

/** What one turn did to its region, from the numbers with that turn in them. */
export function movedPlace(
  after: RegionTurns,
  key: BombRegion,
  survived: boolean,
): RegionPlace | null {
  const place = placeOf(after, key);
  if (place === null) return null;
  const { right = 0, blew = 0 } = after[key] ?? {};
  const before = placeOf(
    {
      ...after,
      [key]: survived ? { right: right - 1, blew } : { right, blew: blew - 1 },
    },
    key,
  );
  return {
    key,
    place,
    moved:
      before === place
        ? 'same'
        : before === null || place < before
          ? 'up'
          : 'down',
  };
}

export function regionWinner(turns: RegionTurns): BombRegion | null {
  const [first] = regionTable(turns);
  return first.place === 1 ? first.key : null;
}
