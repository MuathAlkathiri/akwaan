import {
  Bomb,
  CarFront,
  ChefHat,
  PawPrint,
  Eraser,
  Eye,
  Flag,
  Flame,
  Gamepad2,
  Lightbulb,
  ListOrdered,
  Mail,
  Music,
  Puzzle,
  ScanFace,
  Target,
  createLucideIcon,
  type LucideIcon,
} from "lucide-react";

/** An X and an O: the one mark nobody has to be told the meaning of. */
const XoIcon = createLucideIcon("AkwaanXo", [
  ["path", { d: "M3 3.5 10.5 11", key: "xo-x1" }],
  ["path", { d: "M10.5 3.5 3 11", key: "xo-x2" }],
  ["circle", { cx: "16.75", cy: "16.25", r: "4.25", key: "xo-o" }],
]);

/**
 * One icon per challenge type, assigned once.
 *
 * An icon is an *identifier*, not decoration. Two challenge types wearing the same
 * gamepad — which is what happened to "فيلم مقلوب" and "معلومات منقوصة", both landing
 * on the shared fallback — makes the board unreadable in exactly the way it is meant
 * to be readable at a glance, from across a room.
 *
 * There were two of these resolvers, in the board tile and in the setup review, with
 * different matching rules. That is how the two screens disagreed about what a
 * challenge looked like. This is the only one, and `src/test/challenge-identity.test.ts`
 * enforces that no two entries share an icon.
 *
 * A key this registry does not know still gets the fallback — a new mechanic must not
 * blank the board — but the fallback is unreachable for anything in `CHALLENGE_ICONS`,
 * and adding a mechanic without an icon is a visible omission rather than a silent
 * collision.
 */
export const CHALLENGE_ICONS: Readonly<Record<string, LucideIcon>> = {
  "read-your-opponent": Eye,
  "top-5": ListOrdered,
  closest: Target,
  "one-clue": Lightbulb,
  rakkibha: Puzzle,
  combo: Flame,
  bomb: Bomb,
  "odd-piece": CarFront,
  ekshifni: ScanFace,
  "la-tahriqha": ChefHat,
  "travel-call": Mail,
  eraser: Eraser,
  "qassa-athar": PawPrint,
  "moving-xo": XoIcon,
  marhala: Flag,
  "first-note": Music,
};

/** The icon for anything not in the registry. Never shared with a known type. */
export const CHALLENGE_FALLBACK_ICON: LucideIcon = Gamepad2;

/**
 * The icon for a challenge type.
 *
 * Takes the type's slug or runtime key. Matching is exact rather than by substring:
 * `slug.includes("top")` also matched "top-secret" and anything else containing it,
 * which is the kind of rule that starts correct and quietly stops being so.
 */
export function challengeIcon(challengeKey: string | undefined): LucideIcon {
  if (!challengeKey) return CHALLENGE_FALLBACK_ICON;
  return CHALLENGE_ICONS[challengeKey] ?? CHALLENGE_FALLBACK_ICON;
}

/**
 * Mechanics that are switched off: their screens, panels and stage-router case
 * stay so a runtime already under way still renders, but nothing offers a way in
 * — not match setup, not how-to-play, not admin authoring. The backend refuses
 * them on its own (`RETIRED_MECHANIC_SLUGS`); this keeps the UI from inviting it.
 *
 * ركّبها — owner decision, 2026-12-05: «ركّبها خلاص تكنسلت لا تسوي فيها شي ،
 * اعزلها عن الكود بس لاتحذفها ممكن بعدين نستفيد منها». Production carries it
 * under the legacy ChallengeType slug `distributed-information`, so both are
 * listed. To switch it back on, delete its two entries here and the matching
 * entries in the backend's `RETIRED_MECHANIC_SLUGS` (world-content.constants.ts).
 * The flip does not restore three hand-edited spots; put ركّبها back there too
 * if the product still wants it: `src/app/worlds/page.tsx:28` (the signature
 * sentence), `how-to-play-details.tsx:292` (the same sentence), and
 * `product-visuals.tsx:38` (the mockup tile, now اكشفني).
 */
export const RETIRED_MECHANIC_KEYS: readonly string[] = [
  // ركّبها, retired 2026-12-05.
  "rakkibha",
  "distributed-information",
];

/** Exact match, like `challengeIcon`: no key is normalised into another. */
export function isRetiredMechanic(challengeKey: string | undefined): boolean {
  return challengeKey !== undefined && RETIRED_MECHANIC_KEYS.includes(challengeKey);
}
