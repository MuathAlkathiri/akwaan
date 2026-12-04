/**
 * The two teams' default names. Every session starts with these; the host may
 * rename a team afterwards (product decision 2026-12-04, after a real playtest —
 * reverses the 2026-11-26 rule that nobody could name a team).
 */
export const TEAM_NAMES: readonly string[] = ['الفريق الأول', 'الفريق الثاني'];

/** Longest team name, in characters — short enough for the score bar on a phone. */
export const TEAM_NAME_MAX_LENGTH = 20;
