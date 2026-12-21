import { describe, expect, it, vi } from "vitest";
import { replaySameQuestions } from "@/features/my-matches/replay-same-questions";
import type { MyMatchSummary } from "@/features/my-matches";

const finished = {
  matchId: "match-finished",
  liveSessionId: "session-old",
  occurrences: [0, 1, 2].map((index) => ({
    occurrenceIndex: index,
    worldId: `world-${index}`,
    selectedScopeIds: ["a", "b", "c", "d"].map((scope) => `${index}-${scope}`),
  })),
} as unknown as MyMatchSummary;

const created = {
  reconnectToken: "token-1",
  snapshot: { sessionId: "session-new", revision: 3 },
};

describe("«العبوها من جديد» (owner, 2026-12-21)", () => {
  it("opens a new room and asks the server to copy the finished Match, not to draw", async () => {
    const replayMatch = vi.fn().mockResolvedValue({ sessionId: "session-new" });
    const result = await replaySameQuestions(finished, {
      createSession: vi.fn().mockResolvedValue(created),
      replayMatch,
      cancelSession: vi.fn(),
      takeOverPlayers: vi.fn().mockResolvedValue(undefined),
    });

    expect(result.sessionId).toBe("session-new");
    expect(replayMatch).toHaveBeenCalledWith("session-new", "match-finished");
    expect(
      window.sessionStorage.getItem("live-session-reconnect:session-new"),
    ).toBe("token-1");
  });

  it("cancels the new room when the replay is refused", async () => {
    const cancelSession = vi.fn().mockResolvedValue(undefined);
    const takeOverPlayers = vi.fn();

    await expect(
      replaySameQuestions(finished, {
        createSession: vi.fn().mockResolvedValue(created),
        replayMatch: vi.fn().mockRejectedValue(new Error("refused")),
        cancelSession,
        takeOverPlayers,
      }),
    ).rejects.toThrow();
    expect(cancelSession).toHaveBeenCalledWith("session-new", 3);
    expect(takeOverPlayers).not.toHaveBeenCalled();
  });
});
