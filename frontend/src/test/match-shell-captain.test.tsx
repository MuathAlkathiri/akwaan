import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MatchShell } from "@/features/live-game-session/match/components/match-shell";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";

vi.mock("next/navigation", () => ({
  usePathname: () => "/matches/session-1",
  useParams: () => ({ sessionId: "session-1" }),
}));
vi.mock("@/features/live-game-session/api/live-session-api", () => ({
  setTeamCaptain: vi.fn(() => Promise.resolve()),
}));
vi.mock("@/features/match-setup", () => ({
  adjustUnifiedMatchScore: vi.fn(),
  moveMatchPlayer: vi.fn(() => Promise.resolve()),
  armUnifiedMatchDouble: vi.fn(),
  switchUnifiedMatchTurn: vi.fn(),
}));
// The page's glow asks the catalog for the World; there is no server here.
// The board's QR asks the server for the room's code; not what this file tests.
vi.mock(
  "@/features/live-game-session/match/components/board-late-join",
  () => ({ BoardLateJoin: () => null }),
);
vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  usePlayableWorlds: () => ({ data: [] }),
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));
import { toast } from "sonner";
import { setTeamCaptain } from "@/features/live-game-session/api/live-session-api";
import { moveMatchPlayer } from "@/features/match-setup";

const snapshot = (stage: string = "board", actions: string[] = []) =>
  ({
    sessionId: "session-1",
    status: "active",
    revision: 11,
    teams: [
      { id: "team-1", name: "فريق 1", captainParticipantId: "p1" },
      { id: "team-2", name: "فريق 2" },
    ],
    participants: [
      {
        id: "p1",
        teamId: "team-1",
        role: "team-player",
        presence: "connected",
        displayName: "سارة",
      },
      {
        id: "p2",
        teamId: "team-1",
        role: "team-player",
        presence: "connected",
        displayName: "نورة",
      },
      {
        id: "p3",
        teamId: "team-1",
        role: "team-player",
        presence: "stale",
        displayName: "حنين",
      },
    ],
    match: {
      revision: 7,
      stage: { key: stage },
      availableActions: actions,
      standings: [],
      scoring: { matchTotals: [] },
      unified: {},
    },
  }) as unknown as LiveSessionSnapshot;

function show(
  actor: "controller" | "participant" | "shared-screen",
  stage?: string,
  actions?: string[],
) {
  const resync = vi.fn();
  render(
    <LiveSessionContext.Provider
      value={
        {
          snapshot: snapshot(stage, actions),
          resync,
        } as unknown as React.ContextType<typeof LiveSessionContext>
      }
    >
      <MatchShell actor={actor}>
        <div>challenge</div>
      </MatchShell>
    </LiveSessionContext.Provider>,
  );
  return resync;
}

describe("Match shell captain control", () => {
  it.each(["participant", "shared-screen"] as const)(
    "hides the control from %s",
    (actor) => {
      show(actor);
      expect(
        screen.queryByRole("button", { name: "تغيير قائد الفريق" }),
      ).toBeNull();
    },
  );
  it("shows the control to the controller on the board", () => {
    show("controller");
    expect(
      screen.getByRole("button", { name: "تغيير قائد الفريق" }),
    ).toBeTruthy();
  });
  it("marks who is away, because that is why the host opened this", () => {
    // The host reaches for this control when a captain has vanished. A list
    // that does not say who is actually here lets him pick a second absent
    // player and change nothing.
    show("controller", "challenge");
    fireEvent.click(screen.getByRole("button", { name: "تغيير قائد الفريق" }));
    expect(
      screen.getByRole("option", { name: /حنين — غير متصل/ }),
    ).toBeTruthy();
    expect(screen.getByRole("option", { name: /^نورة$/ })).toBeTruthy();
  });

  it("changes a captain while a challenge is on screen", async () => {
    show("controller", "challenge");
    fireEvent.click(screen.getByRole("button", { name: "تغيير قائد الفريق" }));
    expect(screen.getByText("challenge")).toBeTruthy();
    expect(
      screen.getByRole("option", { name: /سارة — القائد الحالي/ }),
    ).toBeTruthy();
    fireEvent.change(screen.getByTestId("match-captain-team-1"), {
      target: { value: "p2" },
    });
    await waitFor(() =>
      expect(setTeamCaptain).toHaveBeenCalledWith(
        "session-1",
        "team-1",
        "p2",
        11,
      ),
    );
  });

  const open = () =>
    fireEvent.click(screen.getByRole("button", { name: "تغيير قائد الفريق" }));

  it.each(["board", "challenge_result"])(
    "moves a player to the other team from %s",
    async (stage) => {
      vi.mocked(moveMatchPlayer).mockClear();
      const resync = show("controller", stage, ["match:move-player"]);
      open();
      fireEvent.click(
        screen.getByRole("button", { name: /انقله للفريق الثاني.*نورة/ }),
      );
      await waitFor(() => expect(resync).toHaveBeenCalled());
      expect(moveMatchPlayer).toHaveBeenCalledWith({
        sessionId: "session-1",
        participantId: "p2",
        teamId: "team-2",
        expectedMatchRevision: 7,
      });
    },
  );

  it("offers no move when the server does not", () => {
    // A challenge in play, or one paused on the board.
    show("controller", "board", ["match:resume-challenge"]);
    open();
    expect(screen.queryByText("انقله للفريق الثاني")).toBeNull();
  });

  it("says why the server refused", async () => {
    vi.mocked(moveMatchPlayer).mockRejectedValueOnce(
      Object.assign(new Error("refused"), {
        isAxiosError: true,
        response: { status: 400, data: { code: "TEAM_WOULD_BE_EMPTY" } },
      }),
    );
    show("controller", "board", ["match:move-player"]);
    open();
    fireEvent.click(
      screen.getByRole("button", { name: /انقله للفريق الثاني.*نورة/ }),
    );
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "ما ينفع، فريقه بيبقى بدون لاعب متصل.",
      ),
    );
  });
});
