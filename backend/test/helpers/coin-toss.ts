import { MatchUseCases } from '../../src/modules/match/application/match.use-cases';

type Toss = (
  teams: ReadonlyArray<{ id: string }>,
  now: Date,
) => { winnerTeamId: string; roll: number; resolvedAt: Date };

/**
 * Fixes who picks first. The toss is a fair 50/50, and the team that picks a
 * challenge starts it, so a suite that scripts «team one plays, then team two»
 * must say so or it passes by luck. Each suite has its own module registry, so
 * this reaches no other file.
 */
export function coinTossGoesTo(teamIndex: 0 | 1): void {
  (MatchUseCases.prototype as unknown as { tossCoin: Toss }).tossCoin = (
    teams,
    now,
  ) => ({
    winnerTeamId: teams[teamIndex].id,
    roll: teamIndex,
    resolvedAt: now,
  });
}
