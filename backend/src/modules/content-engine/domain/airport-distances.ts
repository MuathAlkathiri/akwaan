import {
  FAMOUS_AIRPORTS,
  OUR_AIRPORTS_SOURCE,
  type FamousAirport,
} from './famous-airports.data';

/** The mean radius of the Earth (IUGG), in kilometres. */
const EARTH_RADIUS_KM = 6371.0088;
/** Nearer than this, players drive it and the slider has nothing to ask. */
const MIN_KM = 300;

/** Great-circle distance between two airports, in whole kilometres. */
export function distanceKm(
  a: Pick<FamousAirport, 'lat' | 'lon'>,
  b: Pick<FamousAirport, 'lat' | 'lon'>,
): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const half =
    Math.sin(radians(b.lat - a.lat) / 2) ** 2 +
    Math.cos(radians(a.lat)) *
      Math.cos(radians(b.lat)) *
      Math.sin(radians(b.lon - a.lon) / 2) ** 2;
  return Math.round(2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(half)));
}

export interface AirportDistance {
  key: string;
  from: string;
  to: string;
  km: number;
  difficulty: 'easy' | 'medium';
  quote: string;
}

/** Which home cities a destination is measured from. */
const ORIGINS: Readonly<Record<FamousAirport['level'], readonly string[]>> = {
  home: ['RUH', 'JED', 'DMM', 'MED', 'AHB', 'TUU'],
  easy: ['RUH', 'JED', 'DMM'],
  medium: ['RUH', 'JED'],
};

/**
 * Every distance the family may ask, worked out by the code from the airports'
 * positions: no model and no page ever states the number.
 */
export function airportDistanceFacts(): AirportDistance[] {
  const facts: AirportDistance[] = [];
  FAMOUS_AIRPORTS.forEach((to, index) => {
    for (const code of ORIGINS[to.level]) {
      const at = FAMOUS_AIRPORTS.findIndex((one) => one.code === code);
      // Two home cities are one pair, whichever is written first.
      if (at === index || (to.level === 'home' && at > index)) continue;
      const from = FAMOUS_AIRPORTS[at];
      const km = distanceKm(from, to);
      if (km < MIN_KM) continue;
      facts.push({
        key: `${from.code}-${to.code}`.toLowerCase(),
        from: from.city,
        to: to.city,
        km,
        difficulty: to.level === 'medium' ? 'medium' : 'easy',
        quote: `${from.code} (${from.lat}, ${from.lon}) – ${to.code} (${to.lat}, ${to.lon}): ${km} km, great circle`,
      });
    }
  });
  return facts;
}

export { OUR_AIRPORTS_SOURCE };
