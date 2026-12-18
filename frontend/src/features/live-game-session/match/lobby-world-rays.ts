/**
 * The colour of the challenge lobby's rays in each World, keyed by the World's
 * slug (never its name, which the admin can change). The slugs are the same
 * on staging and production. Any other World, or none, gets the lavender.
 */
export const DEFAULT_WORLD_RAY = "#EFEAFC";

export const WORLD_RAYS: Readonly<Record<string, string>> = {
  // Video games
  "world-1785784447249": "#EFEAFC",
  // Puzzles
  "world-1786388973542": "#D9F5E5",
  // Music
  music: "#DAF1FF",
  // Movies
  "world-1787503885931": "#FEE6E4",
  // Anime
  "world-1785615381449": "#FEE5EF",
  // Animals
  animals: "#FAEBD2",
  // Food
  "world-1796835723444": "#FFF0B8",
  // Cars
  "world-1787503872700": "#DFE5F0",
};

/** The rays' colour for a World's slug: its own, or the lavender. */
export function worldRayColor(slug: string | null | undefined): string {
  return (slug && WORLD_RAYS[slug]) || DEFAULT_WORLD_RAY;
}
