import { createHash } from 'crypto';
import { airportDistanceFacts } from './airport-distances';
import { FAMOUS_AIRPORTS, type FamousAirport } from './famous-airports.data';

/**
 * «من وين لوين؟»: two airport codes as a boarding pass prints them, read as a
 * trip (owner, 2026-12-28). Every word is the code's: no model names a city.
 */
export interface AirportRoute {
  key: string;
  codes: string;
  trip: string;
  difficulty: 'easy' | 'medium';
  quote: string;
}

/** Trips that touch no home airport, so a code is not always half known. */
const ABROAD = ['IST', 'DXB', 'CAI', 'LHR'];

const rank = (seed: string): string =>
  createHash('sha256').update(seed).digest('hex');
const byCode = new Map(FAMOUS_AIRPORTS.map((one) => [one.code, one]));

/** «للرياض», «لجدة». */
export const toCity = (city: string): string =>
  city.startsWith('ال') ? `لل${city.slice(2)}` : `ل${city}`;

const tripOf = (from: FamousAirport, to: FamousAirport): string =>
  `من ${from.city} ${toCity(to.city)}`;

export function airportRoutes(): AirportRoute[] {
  const pairs = airportDistanceFacts().map(({ key }) => {
    const [from, to] = key.toUpperCase().split('-');
    // Half of the trips are the way back.
    return parseInt(rank(key).slice(0, 2), 16) % 2 ? [to, from] : [from, to];
  });
  const easy = FAMOUS_AIRPORTS.filter(({ level }) => level === 'easy');
  for (const from of ABROAD)
    for (const { code: to } of easy)
      if (from !== to && !pairs.some(([a, b]) => a === to && b === from))
        pairs.push([from, to]);
  return pairs.map(([a, b]) => {
    const from = byCode.get(a)!;
    const to = byCode.get(b)!;
    return {
      key: `${a}-${b}`.toLowerCase(),
      codes: `${a} ثم ${b}`,
      trip: tripOf(from, to),
      difficulty:
        from.level === 'medium' || to.level === 'medium' ? 'medium' : 'easy',
      quote: `${a}: ${from.city} (${from.name}) – ${b}: ${to.city} (${to.name})`,
    };
  });
}

/**
 * Two origins by two destinations, so each half has to be read: with three
 * unrelated trips beside it, the answer is found from one code alone.
 */
export function wrongTrips(key: string): { value: string; reason: string }[] {
  const [from, to] = key
    .toUpperCase()
    .split('-')
    .map((code) => byCode.get(code)!);
  const instead = (of: FamousAirport, not: readonly FamousAirport[]) =>
    FAMOUS_AIRPORTS.filter(
      (one) => one.level === of.level && !not.includes(one),
    ).sort((a, b) => {
      // A code that begins with the same letter tempts most.
      const near = (one: FamousAirport) => (one.code[0] === of.code[0] ? 0 : 1);
      return (
        near(a) - near(b) ||
        (rank(`${key}|${a.code}`) < rank(`${key}|${b.code}`) ? -1 : 1)
      );
    })[0];
  const otherFrom = instead(from, [from, to]);
  const otherTo = instead(to, [from, to, otherFrom]);
  const says = ({ code, city }: FamousAirport) => `${code} رمز مطار ${city}.`;
  return [
    { value: tripOf(from, otherTo), reason: says(to) },
    { value: tripOf(otherFrom, to), reason: says(from) },
    { value: tripOf(otherFrom, otherTo), reason: `${says(from)} ${says(to)}` },
  ];
}
