import { isRetiredMechanic } from "@/features/live-game-session/match/challenge-identity";
import type { PlayableWorld } from "../types";

/**
 * The signature mechanic each headline World is known by, for the home card
 * subtitle. Matched by slug/name alias so an admin can rename a World in Arabic
 * without the label disappearing. Presentational only — it never decides what a
 * World actually plays; the board does. A World with no known signature simply
 * shows no subtitle rather than a wrong one.
 */
const WORLD_SIGNATURES: ReadonlyArray<{
  /** The mechanic's key, so a retired one drops out without its entry being lost. */
  key: string;
  label: string;
  aliases: readonly string[];
}> = [
  {
    key: "top-5",
    label: "أفضل 5",
    aliases: ["football", "soccer", "كرة-القدم", "كورة", "كرة"],
  },
  {
    key: "marhala",
    label: "المرحلة",
    aliases: ["video-games", "videogames", "games", "gaming", "العاب", "ألعاب", "فيديو"],
  },
  {
    key: "rakkibha",
    label: "ركّبها",
    aliases: ["puzzles", "puzzle", "alghaz", "الغاز", "ألغاز", "لغز"],
  },
  { key: "combo", label: "الكومبو", aliases: ["anime", "animé", "انمي", "أنمي"] },
];

const normalize = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[أإآ]/g, "ا");

/** The signature mechanic label for a World, or undefined when none is known. */
export function worldSignatureLabel(world: PlayableWorld): string | undefined {
  const slug = normalize(world.slug);
  const name = normalize(world.name);
  // A retired signature shows no subtitle rather than a mechanic nobody can play.
  return WORLD_SIGNATURES.filter(({ key }) => !isRetiredMechanic(key)).find(({ aliases }) =>
    aliases.some((alias) => {
      const target = normalize(alias);
      return (
        slug === target ||
        slug.includes(target) ||
        name === target ||
        name.includes(target)
      );
    }),
  )?.label;
}
