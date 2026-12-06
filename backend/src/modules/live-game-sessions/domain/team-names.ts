/**
 * The two teams' default names. Every session starts with these; the host may
 * rename a team afterwards (product decision 2026-12-04, after a real playtest —
 * reverses the 2026-11-26 rule that nobody could name a team).
 */
export const TEAM_NAMES: readonly string[] = ['الفريق الأول', 'الفريق الثاني'];

/** Longest team name, in characters — short enough for the score bar on a phone. */
export const TEAM_NAME_MAX_LENGTH = 20;

/**
 * A team name as the session stores and compares it.
 *
 * Invisible format characters (`\p{Cf}`: zero-width spaces and joiners, bidi
 * marks and overrides) are stripped first, so they can neither pad a name past
 * the limit, make an empty one look filled, nor make «الفريق» differ from
 * itself. Then the ends are trimmed and inner runs of whitespace collapse to one
 * space.
 */
export function normaliseTeamName(name: string): string {
  return name
    .replace(/\p{Cf}/gu, '')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * The wire's own bound on a rename, far above the rule.
 *
 * Only a guard against a payload that is not a name at all. The session owns
 * the rule (code points, after `normaliseTeamName`), so any name a person could
 * type reaches it and is refused as `INVALID_TEAM_NAME`, never by the validator.
 */
export const TEAM_NAME_WIRE_MAX_LENGTH = TEAM_NAME_MAX_LENGTH * 10;
