/**
 * How many phones, on which teams, a mechanic needs before it can start.
 *
 * A domain type because the Match *persists* it: a prepared position records the
 * requirement it was prepared against, so a reload — or a backend restart — reports
 * the same conditions rather than re-deriving them and possibly disagreeing.
 *
 * The values themselves are declared by each mechanic's launcher, which stays the
 * source of truth; this is only the shape they are stated in.
 */
export interface MatchChallengeReadinessRequirement {
  /** Connected, team-assigned players each team needs. */
  minParticipantsPerTeam: number;
  /** Absent when the mechanic imposes no upper bound. */
  maxParticipantsPerTeam?: number;
  /** True when *both* teams must satisfy the range, not just one. */
  requiresBothTeams: boolean;
  /** True when a participant without a team cannot take part. */
  requiresTeamAssignment: boolean;
  /** True when a joined-but-disconnected phone does not count. */
  requiresConnectedPresence: boolean;
}

/**
 * The floor under every challenge: one player on each side.
 *
 * Starting the session is deliberately not blocked — the waiting room lets a
 * host begin with a side empty, because the QR stays up on the challenge screen
 * for whoever is late. So the block lives at the challenge instead, where it
 * would otherwise be played by a team that cannot answer it.
 *
 * It asks for a team-assigned player and not a connected one. A mechanic that
 * needs no phones has no reason to care whether a screen is awake, and a
 * mechanic that does care states its own requirement, which wins over this.
 */
export const EVERY_TEAM_NEEDS_A_PLAYER: MatchChallengeReadinessRequirement = {
  minParticipantsPerTeam: 1,
  requiresBothTeams: true,
  requiresTeamAssignment: true,
  requiresConnectedPresence: false,
};
