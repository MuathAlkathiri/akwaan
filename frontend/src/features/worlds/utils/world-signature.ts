import { isRetiredMechanic } from "@/features/live-game-session/match/challenge-identity";
import type { PlayableScope, PlayableWorld } from "../types";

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
  {
    key: "travel-call",
    label: "رسالة من المسافر",
    aliases: ["countries", "الدول", "دول"],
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

/**
 * A World's own challenge, read from its playable Scopes: the board slot whose
 * family is `signature`. The catalogue makes a signature mechanic exclusive to
 * one World, so this answers for a World added next month with no edit here,
 * and it names the mechanic the way the World's board does (`displayName`).
 *
 * When Scopes disagree (one renamed, say), the name most of them use wins. A
 * retired mechanic never counts, and a World with no signature slot answers
 * undefined rather than a guess.
 */
export function worldSignatureFromScopes(
  scopes: readonly PlayableScope[] | undefined,
): string | undefined {
  const votes = new Map<string, number>();
  for (const scope of scopes ?? []) {
    const slot = scope.usableSlots.find(
      (entry) =>
        entry.family === "signature" &&
        !isRetiredMechanic(entry.challengeTypeSlug) &&
        entry.displayName.trim(),
    );
    if (!slot) continue;
    const label = slot.displayName.trim();
    votes.set(label, (votes.get(label) ?? 0) + 1);
  }
  let best: string | undefined;
  let bestVotes = 0;
  for (const [label, count] of votes) {
    if (count > bestVotes) {
      best = label;
      bestVotes = count;
    }
  }
  return best;
}
