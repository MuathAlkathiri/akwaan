/**
 * The team that goes first in a challenge where one team has to: the team that
 * picked it on the board (owner, 2026-12-26). A launch that knows no picking
 * team, or names one that is not playing, opens with the first team.
 */
export function startingTeamOf(
  teams: readonly string[],
  startingTeamId?: string,
): string {
  return startingTeamId && teams.includes(startingTeamId)
    ? startingTeamId
    : teams[0];
}

/**
 * The teams in the order they play, for a mechanic whose turns follow its
 * stored team list. Only for one whose screens take their places from the
 * session instead of that list.
 */
export function teamsInPlayOrder(
  teams: readonly string[],
  startingTeamId?: string,
): string[] {
  const first = startingTeamOf(teams, startingTeamId);
  return [first, ...teams.filter((team) => team !== first)];
}
