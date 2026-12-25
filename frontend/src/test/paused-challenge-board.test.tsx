import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { UnifiedBoard } from "@/features/live-game-session/match/components/unified-board";
import { NextPickPhone } from "@/features/live-game-session/match/components/next-pick-phone";
import type {
  MatchSlotKey,
  UnifiedBoardPosition,
} from "@/features/live-game-session/match/types";

/**
 * «العودة إلى اللوحة» pauses (owner, 2026-12-21): the paused circle reopens
 * the same challenge, and no other circle opens until it is finished.
 */

const mocks = vi.hoisted(() => ({
  prepareUnifiedChallenge: vi.fn(),
  resumePausedChallenge: vi.fn(),
}));
vi.mock("@/features/match-setup", () => ({
  prepareUnifiedChallenge: mocks.prepareUnifiedChallenge,
  resumePausedChallenge: mocks.resumePausedChallenge,
  occurrenceLabel: (index: number) => `العالم ${index + 1}`,
}));
vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  usePlayableWorlds: () => ({ data: [] }),
}));

const SLOTS: MatchSlotKey[] = ["slot_1", "slot_2", "slot_3", "slot_4"];
const PAUSED_KEY = "0#slot_2";

function positions(): UnifiedBoardPosition[] {
  return [0, 1, 2].flatMap((occurrenceIndex) =>
    SLOTS.map((slotKey) => {
      const positionKey = `${occurrenceIndex}#${slotKey}`;
      return {
        positionKey,
        occurrenceIndex,
        worldId: `world-${occurrenceIndex}`,
        slotKey,
        challengeKey: "bomb",
        challengeName: "القنبلة",
        launchability: "launchable",
        status: "available",
        ...(positionKey === PAUSED_KEY
          ? {
              status: "in_progress",
              runtimeId: "runtime-1",
              pausedAt: "2026-12-21T10:00:00.000Z",
            }
          : {}),
      } as UnifiedBoardPosition;
    }),
  );
}

function board() {
  const teams = [
    { teamId: "team-a", name: "ألفا", signedTotal: 0, displayTotal: 0 },
    { teamId: "team-b", name: "بيتا", signedTotal: 0, displayTotal: 0 },
  ];
  const all = positions();
  const snapshot = {
    sessionId: "session-1",
    teams: [],
    match: {
      id: "match-1",
      revision: 6,
      // The server offers no launch while one waits on the board.
      availableActions: ["match:resume-challenge"],
      standings: teams,
      scoring: { matchTotals: teams },
      unified: {
        selectingTeamId: "team-a",
        occurrences: [0, 1, 2].map((occurrenceIndex) => ({
          occurrenceIndex,
          worldId: `world-${occurrenceIndex}`,
          worldName: `عالم ${occurrenceIndex}`,
          selectedScopes: [],
        })),
        board: {
          positions: all,
          totalPositionCount: 12,
          completedPositionCount: 0,
        },
      },
    },
  };
  return (
    <QueryClientProvider client={new QueryClient()}>
      <LiveSessionContext.Provider
        value={{ snapshot, resync: vi.fn() } as never}
      >
        <UnifiedBoard actor="controller" />
      </LiveSessionContext.Provider>
    </QueryClientProvider>
  );
}

describe("a challenge paused on the board", () => {
  it("reopening its circle resumes it — never prepares a new one", async () => {
    mocks.resumePausedChallenge.mockResolvedValue({});
    render(board());
    expect(screen.getByRole("heading", { name: "كمّلوا التحدي اللي وقفتوه" })).toBeInTheDocument();

    fireEvent.click(screen.getByTestId(`unified-position-${PAUSED_KEY}`));

    await waitFor(() =>
      expect(mocks.resumePausedChallenge).toHaveBeenCalledWith({
        sessionId: "session-1",
        expectedMatchRevision: 6,
        occurrenceIndex: 0,
        slotKey: "slot_2",
        commandId: expect.any(String),
      }),
    );
    expect(mocks.prepareUnifiedChallenge).not.toHaveBeenCalled();
  });

  it("does not open any other circle while it waits", () => {
    render(board());
    fireEvent.click(screen.getByTestId("unified-position-1#slot_1"));
    expect(mocks.prepareUnifiedChallenge).not.toHaveBeenCalled();
  });

  it("on the picker's phone, only the paused challenge can be picked", () => {
    const onPick = vi.fn();
    const all = positions();
    render(
      <NextPickPhone
        groups={[0, 1, 2].map((occurrenceIndex) => ({
          occurrenceIndex,
          worldName: `عالم ${occurrenceIndex}`,
          positions: all.filter(
            (position) => position.occurrenceIndex === occurrenceIndex,
          ),
        }))}
        onPick={onPick}
      />,
    );
    const open = screen
      .getAllByTestId("next-pick-option")
      .filter((button) => button.getAttribute("data-open") === "true");
    expect(open.map((button) => button.dataset.positionKey)).toEqual([
      PAUSED_KEY,
    ]);
    expect(open[0]).toHaveTextContent("كمّلوا القنبلة");
  });
});
