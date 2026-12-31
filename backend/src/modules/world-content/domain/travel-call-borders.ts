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
/** One straight side of an outline, the way its ring walks it. */
type Side = [from: Point, to: Point];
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
let unasked: Point[][] | undefined;
/** The land no map asks about. */
const otherLand = (): Point[][] => (unasked ??= read(TRAVEL_CALL_OTHER_LAND));

const sidesOf = (rings: Point[][]): Side[] =>
  rings.flatMap((ring) => ring.map((to, i): Side => [ring.at(i - 1)!, to]));

let walked: Set<string> | undefined;
/**
 * A country's sides with the sea across them. Two neighbours walk the border
 * between them in opposite directions, so a side nobody walks back is shore.
 */
function shoreOf(code: string): Side[] {
  const everySide = (walked ??= new Set(
    [...Object.keys(TRAVEL_CALL_OUTLINES).map(outlineOf), otherLand()]
      .flatMap(sidesOf)
      .map(([from, to]) => `${from}|${to}`),
  ));
  return sidesOf(outlineOf(code)).filter(
    ([from, to]) => !everySide.has(`${to}|${from}`),
  );
}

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
  !goRound(otherLand(), pin) &&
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

/** From a pin to the nearest of these sides, along the globe. */
function reach(sides: Side[], { lat, lng }: LatLng): number {
  const pin = onGlobe([lng, lat]);
  let near = Infinity;
  for (const [from, to] of sides) {
    const [a, b] = [onGlobe(from), onGlobe(to)];
    const side = cross(a, b);
    const size = Math.hypot(...side);
    // Straight across to the side when that lands between its two ends.
    const across =
      size > 0 &&
      dot(cross(side, a), pin) >= 0 &&
      dot(cross(b, side), pin) >= 0;
    near = Math.min(
      near,
      across
        ? Math.abs(Math.asin(dot(side, pin) / size))
        : Math.min(angle(pin, a), angle(pin, b)),
    );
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
  const km = reach(sidesOf(rings), pin);
  if (km < ON_THE_LINE_KM) return 0;
  const slip = TRAVEL_CALL_DISTANCES_KM[mapKey][0] / 2;
  const forgiven =
    km <= slip &&
    (TRAVEL_CALL_SMALL_COUNTRIES.includes(code) ||
      (isSea(pin) && reach(shoreOf(code), pin) <= slip));
  return forgiven ? 0 : km;
}

/** How finely a country is searched for the point deepest inside it. */
const HEART_STEPS = 24;
const hearts = new Map<string, LatLng>();

/**
 * One fixed point well inside a country: of a grid over its biggest piece, the
 * one farthest from any border. Where «رائد» pins a country he names, so naming
 * it twice is the same pin twice.
 */
export function countryHeart(code: string): LatLng {
  const known = hearts.get(code);
  if (known) return known;
  const rings = outlineOf(code);
  const box = (ring: Point[]) => {
    const lngs = ring.map(([lng]) => lng);
    const lats = ring.map(([, lat]) => lat);
    const [west, east] = [Math.min(...lngs), Math.max(...lngs)];
    const [south, north] = [Math.min(...lats), Math.max(...lats)];
    return { west, south, wide: east - west, tall: north - south };
  };
  const { west, south, wide, tall } = rings
    .map(box)
    .reduce((a, b) => (b.wide * b.tall > a.wide * a.tall ? b : a));
  const corners = rings.flat();
  // Near enough on a flat map: only which point is deepest is wanted, and this
  // runs while a round waits.
  const narrow = Math.cos(((south + tall / 2) * Math.PI) / 180);
  let heart: LatLng = { lat: south + tall / 2, lng: west + wide / 2 };
  let deepest = 0;
  for (let i = 1; i < HEART_STEPS; i += 1)
    for (let j = 1; j < HEART_STEPS; j += 1) {
      const at = {
        lat: south + (tall * i) / HEART_STEPS,
        lng: west + (wide * j) / HEART_STEPS,
      };
      if (!goRound(rings, at)) continue;
      let deep = Infinity;
      for (const [lng, lat] of corners)
        deep = Math.min(
          deep,
          ((lng - at.lng) * narrow) ** 2 + (lat - at.lat) ** 2,
        );
      if (deep > deepest) [heart, deepest] = [at, deep];
    }
  // An outline that runs past 180° comes back onto the globe.
  if (heart.lng > 180) heart = { ...heart, lng: heart.lng - 360 };
  if (heart.lng < -180) heart = { ...heart, lng: heart.lng + 360 };
  heart = {
    lat: Math.round(heart.lat * 100) / 100,
    lng: Math.round(heart.lng * 100) / 100,
  };
  hearts.set(code, heart);
  return heart;
}
