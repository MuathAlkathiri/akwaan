import { isRetiredMechanic } from "@/features/live-game-session/match/challenge-identity";
import { worldColour } from "@/lib/world-colour";
import type { PlayableScope, PlayableWorld } from "../../types";
import { worldSignatureFromScopes } from "../../utils/world-signature";

/** A challenge as the home page shows it: what it is called and where it lives. */
export interface HomeChallenge {
  slug: string;
  name: string;
  /** The one World that has it; none for a challenge every World has. */
  world?: Pick<PlayableWorld, "name" | "slug" | "icon" | "banner">;
  /** Its World is only announced, so it cannot be played yet. */
  soon?: true;
}

/** A World's own challenge, or null when its Scopes carry none. */
export type WorldSignature = Pick<HomeChallenge, "slug" | "name"> | null;

/** Every World's board has these three (the roadmap's shared challenges). */
const SHARED: readonly HomeChallenge[] = [
  { slug: "read-your-opponent", name: "اقرأ خصمك" },
  { slug: "bomb", name: "القنبلة" },
  { slug: "closest", name: "مين أقرب" },
];

/**
 * Paused by the owner, so not promised here even while a World's board still
 * carries one. The board decides for itself; this is only what the page says.
 */
const PAUSED: ReadonlySet<string> = new Set([
  "odd-piece",
  "ekshifni",
  "rakkibha",
  "distributed-information",
]);

/** The mechanic behind the name `worldSignatureFromScopes` settles on. */
export function signatureOf(
  all: readonly PlayableScope[] | undefined,
): WorldSignature {
  const scopes = all?.map((scope) => ({
    ...scope,
    usableSlots: scope.usableSlots.filter(
      ({ challengeTypeSlug }) => !PAUSED.has(challengeTypeSlug),
    ),
  }));
  const name = worldSignatureFromScopes(scopes);
  if (!name) return null;
  for (const scope of scopes ?? []) {
    const slot = scope.usableSlots.find(
      (entry) =>
        entry.family === "signature" && entry.displayName.trim() === name,
    );
    if (slot) return { slug: slot.challengeTypeSlug, name };
  }
  return null;
}

/**
 * What the page may promise: the shared challenges, then the own challenge of
 * each World that is open now. A World that is hidden or only announced is not
 * in `worlds`, so its challenge cannot be advertised.
 */
export function homeChallenges(
  worlds: readonly PlayableWorld[],
  signatures: Readonly<Record<string, WorldSignature>>,
): HomeChallenge[] {
  return [
    ...SHARED.filter(({ slug }) => !isRetiredMechanic(slug)),
    ...worlds.flatMap((world) => {
      const signature = signatures[world.id];
      return signature ? [{ ...signature, world }] : [];
    }),
  ];
}

/**
 * The own challenge of a World that may still be only announced, by World slug.
 * Such a World's Scopes are not served, so the challenge cannot be read from
 * them as `signatureOf` does. Once the World opens, this is no longer used.
 */
const ANNOUNCED: ReadonlyMap<
  string,
  Pick<HomeChallenge, "slug" | "name">
> = new Map([
  ["world-1796835723444", { slug: "la-tahriqha", name: "لا تحرقها" }],
  ["world", { slug: "travel-call", name: "رسالة من المسافر" }],
]);

/** What the announced Worlds will bring. Only «كل التحديات» shows these. */
export function challengesOnTheWay(
  upcoming: readonly PlayableWorld[],
): HomeChallenge[] {
  return upcoming.flatMap((world) => {
    const challenge = ANNOUNCED.get(world.slug);
    return challenge ? [{ ...challenge, world, soon: true as const }] : [];
  });
}

/** «عالم كرة القدم», whichever way the World was named. */
export function worldTitle(name: string): string {
  return /^عالم(\s|$)/.test(name.trim()) ? name.trim() : `عالم ${name.trim()}`;
}

/** «كرة القدم»: under a small planet the word «عالم» only repeats itself. */
export function worldShortName(name: string): string {
  return name.trim().replace(/^عالم\s+/, "");
}

/** A challenge's panel: its World's hue, light enough to draw on. */
const PANEL: Readonly<Record<string, string>> = {
  "top-5": "#5E8A3A",
  "first-note": "#3D6CA8",
  laqatha: "#B0483F",
  marhala: "#9A45B5",
  "moving-xo": "#2C8572",
  combo: "#B8557F",
  "qassa-athar": "#A9782E",
  "travel-call": "#2A8CA6",
  "la-tahriqha": "#C06A2B",
};

export function challengeColour({ slug, world }: HomeChallenge): string {
  if (!world) return "var(--look-purple)";
  return PANEL[slug] ?? worldColour(world.slug);
}
