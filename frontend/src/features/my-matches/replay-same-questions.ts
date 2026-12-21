import {
  cancelLiveSession,
  createLiveSession,
  takeOverPreviousPlayers,
} from "@/features/live-game-session/api/live-session-api";
import {
  createConfiguredMatch,
  replayFinishedMatch,
  type ConfiguredMatchCreation,
} from "@/features/match-setup";
import { createReplayDraft } from "./replay";
import type { MyMatchSummary } from "./types";

const DEFAULT_DEPENDENCIES = {
  createSession: createLiveSession,
  replayMatch: replayFinishedMatch,
  cancelSession: cancelLiveSession,
  takeOverPlayers: takeOverPreviousPlayers,
};

/**
 * «العبوها من جديد»: the finished Match again, same board and same questions
 * (owner, 2026-12-21).
 *
 * The room is opened exactly as setup opens it — a new session, then the Match
 * in one request, and the session cancelled if the Match cannot be made — but
 * the Match is copied by the server from the finished one rather than drawn.
 * «نبغى ثأر!» stays the rematch with fresh questions.
 */
export async function replaySameQuestions(
  match: MyMatchSummary,
  dependencies: Partial<typeof DEFAULT_DEPENDENCIES> = {},
): Promise<ConfiguredMatchCreation> {
  const resolved = { ...DEFAULT_DEPENDENCIES, ...dependencies };
  const created = await createConfiguredMatch(createReplayDraft(match), {
    createSession: resolved.createSession,
    createMatch: (sessionId) => resolved.replayMatch(sessionId, match.matchId),
    cancelSession: resolved.cancelSession,
  });
  // As setup does: the phones still in the host's previous game follow.
  void resolved.takeOverPlayers(created.sessionId).catch(() => undefined);
  try {
    window.sessionStorage.setItem(
      `live-session-reconnect:${created.sessionId}`,
      created.reconnectToken,
    );
  } catch {
    // A storage-denied browser still has a real Match to play.
  }
  return created;
}
