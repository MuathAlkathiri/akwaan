import { WORLD_RAYS } from "@/features/live-game-session/match/lobby-world-rays";

/** The games' purple: also what a World nobody has coloured yet gets. */
const FALLBACK = "#4A2A9E";

/** Each World's glow, by its Arabic name without «عالم». */
const BY_NAME: Readonly<Record<string, string>> = {
  الأغاني: "#14496B",
  الموسيقى: "#14496B",
  الألعاب: FALLBACK,
  "ألعاب الفيديو": FALLBACK,
  الأفلام: "#7A1F28",
  الألغاز: "#12594E",
  الأنمي: "#8A2F66",
  "كرة القدم": "#1F6B35",
  الحيوانات: "#7A5520",
  الدول: "#0F6F86",
  الأكل: "#A34E12",
};

/** The same, by the slug the server sends; a name can change in the admin. */
const BY_SLUG: Readonly<Record<string, string>> = {
  // Football kept its first, temporary slug.
  test: "#1F6B35",
  world: "#0F6F86",
  music: "#14496B",
  "world-1785784447249": FALLBACK,
  "world-1787503885931": "#7A1F28",
  "world-1786388973542": "#12594E",
  "world-1785615381449": "#8A2F66",
  animals: "#7A5520",
  "world-1796835723444": "#A34E12",
};

/**
 * The pale colour older screens still pass (`rayColor`), read back to its
 * World, so a screen that has not been converted lights the right glow.
 */
const BY_RAY: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(BY_SLUG).flatMap(([slug, colour]) => {
    const ray = WORLD_RAYS[slug];
    return ray ? [[ray.toUpperCase(), colour]] : [];
  }),
);

const own = (table: Readonly<Record<string, string>>, key: string) =>
  Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;

/**
 * The colour a World lights its page with, from its slug, its Arabic name
 * (with or without «عالم»), or the pale ray colour an older screen carries.
 */
export function worldColour(slugOrName: string): string {
  return knownWorldColour(slugOrName) ?? FALLBACK;
}

/** The same, or nothing when this World has no colour of its own yet. */
export function knownWorldColour(slugOrName: string): string | undefined {
  const key = slugOrName.trim();
  return (
    own(BY_SLUG, key) ??
    own(BY_NAME, key.replace(/^عالم\s+/, "")) ??
    own(BY_RAY, key.toUpperCase())
  );
}
