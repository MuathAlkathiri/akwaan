import type { RegionPlace } from "./bomb.api";
import { isRegion, REGION_KEYS } from "./regions";

/**
 * How a bomb ended, with an address of its own, so that a reply on X shows a
 * picture of it: `/bomb/r/s-5`, survived as number 5; `/bomb/r/b-4-western-1`,
 * blew up after four, from the region that is first today; `/bomb/r/f`, thrown
 * at a friend it went off on. No name and no phone. Anything else reads as no
 * result.
 */
export interface BombResult {
  outcome: "survived" | "blew-up" | "friend";
  /** Who held it before. Nothing is said of it for a friend. */
  count: number;
  /** The player's region, when it is ranked today. */
  region: Pick<RegionPlace, "key" | "place"> | null;
}

const CODE =
  /^(?:([sb])-(0|[1-9]\d{0,2})|f)(?:-([a-z]+(?:-[a-z]+)?)-([1-9]\d?))?$/;
const LETTER = { survived: "s", "blew-up": "b", friend: "f" } as const;

/** The result a link's code names, or `null` when no bomb ends that way. */
export function readBombResult(code: string): BombResult | null {
  const match = CODE.exec(code);
  if (!match) return null;
  const [, letter, number, key, place] = match;
  const count = Number(number ?? 0);
  if (letter === "s" && count === 0) return null;
  if (key && (!isRegion(key) || Number(place) > REGION_KEYS.length))
    return null;
  return {
    outcome:
      letter === "s" ? "survived" : letter === "b" ? "blew-up" : "friend",
    count,
    region: key && isRegion(key) ? { key, place: Number(place) } : null,
  };
}

/** Its address; the page's own when a link could not hold it. */
export function bombResultPath({ outcome, count, region }: BombResult): string {
  const code = [
    LETTER[outcome],
    ...(outcome === "friend" ? [] : [count]),
    ...(region ? [region.key, region.place] : []),
  ].join("-");
  return readBombResult(code) ? `/bomb/r/${code}` : "/bomb";
}
