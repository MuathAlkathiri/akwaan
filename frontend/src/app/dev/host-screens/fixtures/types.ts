import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * One mechanic on the bench: what its challenge screen and its result recap
 * are fed. Hand-written, illustrative values for layout review only — never
 * real content and never read by the game.
 *
 * Team ids are `team-a` and `team-b`; participants are `p-a1`, `p-a2`, `p-b1`,
 * `p-b2` (see `../bench.tsx`).
 */
export interface MechanicBenchFixture {
  /** The runtime's `mode.key`, which picks the renderer. */
  modeKey: string;
  /** The board position's `challengeKey`. */
  challengeKey: string;
  /** The Arabic challenge name, as the board shows it. */
  challengeName: string;
  requiresPhones: boolean;
  /**
   * The challenge in play, as the host screen sees it. Variants are named
   * states worth looking at (e.g. `question`, `reveal`); the first is the
   * default.
   */
  challenge: Record<
    string,
    Pick<GameplayRuntimeSnapshot, "status" | "modeState"> &
      Partial<GameplayRuntimeSnapshot>
  >;
  /** The `challengeResult.details` the recap reads, with the winner. */
  result: {
    winnerTeamId: string | null;
    tie?: boolean;
    details: Record<string, unknown>;
  };
  /** Other results worth looking at, by `?variant=`. */
  resultVariants?: Record<string, MechanicBenchFixture["result"]>;
}
