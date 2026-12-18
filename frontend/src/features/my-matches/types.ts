import type { MatchTitleHolder } from "@/features/live-game-session/match/types/match";

export type MatchResumeState =
  "resumable" | "session_expired" | "session_terminal";

export interface MyMatchSummary {
  matchId: string;
  liveSessionId: string;
  status: string;
  stage: string;
  resumeState: MatchResumeState;
  resumable: boolean;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  teams: Array<{
    id: string;
    name: string;
    signedScore: number;
    displayScore: number;
  }>;
  occurrences: Array<{
    occurrenceIndex: number;
    worldId: string;
    selectedScopeIds: string[];
  }>;
  progress: { completedChallenges: number; totalChallenges: number };
  result?: { winnerTeamId: string | null; tie: boolean };
  /**
   * The Match's MVP, worked out from its stored results. Completed Matches
   * only; null (or absent, from an older backend) when it cannot be told.
   */
  mvp?: MyMatchMvp | null;
  /** A short number to quote when reporting a problem, when the server has one. */
  matchNumber?: string;
}

export interface MyMatchMvp {
  holder: MatchTitleHolder;
  correct: number;
  /** «14 جواب صح في المباراة». */
  statAr: string;
}

export interface MyMatchesPage {
  active: MyMatchSummary[];
  completed: MyMatchSummary[];
  pagination: {
    page: number;
    limit: number;
    completedTotal: number;
    hasMore: boolean;
  };
}
