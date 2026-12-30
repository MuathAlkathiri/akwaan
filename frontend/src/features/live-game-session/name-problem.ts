/**
 * A human display name, Unicode-aware, matching the server's own rule.
 *
 * `\p{M}` is the fix: Arabic diacritics are *combining marks*, not letters, so a
 * letters-and-numbers pattern rejected "مُعاذ" while accepting "معاذ". It stays a
 * whitelist rather than free text — format characters are still excluded, which
 * is what keeps bidi overrides out of a name every phone in the room renders.
 */
const DISPLAY_NAME_PATTERN = /^[\p{L}\p{M}\p{N} _-]*$/u;

/** Why the name cannot go on, or nothing when it can. */
export function nameProblem(name: string): string | undefined {
  const trimmed = name.trim();
  if (!trimmed) return "اسمك أول، عشان يعرفونك";
  if (!DISPLAY_NAME_PATTERN.test(trimmed)) return "استخدم الحروف والأرقام فقط";
  return undefined;
}
