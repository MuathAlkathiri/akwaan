import type { LatLng } from './travel-call-content.policy';
import { TRAVEL_CALL_DISTANCES_KM, TravelCallMapKey } from './travel-call-maps';
import {
  TRAVEL_CALL_OTHER_LAND,
  TRAVEL_CALL_OUTLINES,
  TRAVEL_CALL_SMALL_COUNTRIES,
} from './travel-call-outlines.data';

/**
 * How far a pin is from a whole country. The outlines come from the script that
 * draws the maps, so what pays is what players see. Only the server measures.
 */

type Point = [lng: number, lat: number];
type Vector = [number, number, number];

const EARTH_RADIUS_KM = 6371;
/** Nearer than a metre is on the line, and the line belongs to both sides. */
const ON_THE_LINE_KM = 0.001;

/** The rings of an outline, as the maps script wrote them. */
function read(outline: string): Point[][] {
  return outline.split(';').map((ring) => {
    let [lng, lat] = [0, 0];
    return ring.split(' ').map((step): Point => {
      const [dx, dy] = step.split(',').map(Number);
      return [(lng += dx) / 1000, (lat += dy) / 1000];
    });
  });
}

const known = new Map<string, Point[][]>();
/** Read once each: a Match asks about a handful of them. */
function outlineOf(code: string): Point[][] {
  let rings = known.get(code);
  if (!rings) known.set(code, (rings = read(TRAVEL_CALL_OUTLINES[code])));
  return rings;
}
let otherLand: Point[][] | undefined;

/**
 * Whether the rings go round a pin. They are counted by the way they turn, as a
 * browser fills them: a country closed inside another is a ring turning back,
 * and land two outlines share turns twice the same way.
 */
function goRound(rings: Point[][], { lat, lng }: LatLng): boolean {
  // A ring that crosses 180° runs on past it, so ask on that side as well.
  return [lng, lng - 360, lng + 360].some((x) => {
    let turns = 0;
    for (const ring of rings)
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [ax, ay] = ring[j];
        const [bx, by] = ring[i];
        if (ay > lat === by > lat) continue;
        if (x < ((bx - ax) * (lat - ay)) / (by - ay) + ax)
          turns += by > ay ? 1 : -1;
      }
    return turns !== 0;
  });
}

const isSea = (pin: LatLng): boolean =>
  !goRound((otherLand ??= read(TRAVEL_CALL_OTHER_LAND)), pin) &&
  !Object.keys(TRAVEL_CALL_OUTLINES).some((code) =>
    goRound(outlineOf(code), pin),
  );

const onGlobe = ([lng, lat]: Point): Vector => {
  const [x, y] = [(lng * Math.PI) / 180, (lat * Math.PI) / 180];
  return [Math.cos(y) * Math.cos(x), Math.cos(y) * Math.sin(x), Math.sin(y)];
};
const dot = (a: Vector, b: Vector): number =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const angle = (a: Vector, b: Vector): number =>
  Math.atan2(Math.hypot(...cross(a, b)), dot(a, b));

/** From a pin to the nearest side of any ring, along the globe. */
function reach(rings: Point[][], { lat, lng }: LatLng): number {
  const pin = onGlobe([lng, lat]);
  let near = Infinity;
  for (const ring of rings) {
    let a = onGlobe(ring[ring.length - 1]);
    for (const corner of ring) {
      const b = onGlobe(corner);
      const side = cross(a, b);
      const size = Math.hypot(...side);
      // Straight across to the side when that lands between its two ends.
      const across =
        size > 0 &&
        dot(cross(side, a), pin) >= 0 &&
        dot(cross(b, side), pin) >= 0;
      near = Math.min(
        near,
        across ? Math.abs(Math.asin(dot(side, pin) / size)) : angle(pin, b),
      );
      a = b;
    }
  }
  return near * EARTH_RADIUS_KM;
}

/**
 * Kilometres from a pin to a country, and 0 wherever a finger may call inside
 * it: within its borders, in the sea just off its shore, or beside a country
 * too small to hit.
 */
export function countryKm(
  mapKey: TravelCallMapKey,
  code: string,
  pin: LatLng,
): number {
  const rings = outlineOf(code);
  if (goRound(rings, pin)) return 0;
  const km = reach(rings, pin);
  if (km < ON_THE_LINE_KM) return 0;
  const slip = TRAVEL_CALL_DISTANCES_KM[mapKey][0] / 2;
  const forgiven =
    km <= slip && (TRAVEL_CALL_SMALL_COUNTRIES.includes(code) || isSea(pin));
  return forgiven ? 0 : km;
}
