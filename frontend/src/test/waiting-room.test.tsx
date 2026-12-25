import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { WaitingRoom } from "@/features/live-game-session/components/waiting-room";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";

const api = vi.hoisted(() => ({
  getJoinAccess: vi.fn(),
  createJoinAccess: vi.fn(),
  assignParticipantTeam: vi.fn(),
  removeLiveParticipant: vi.fn(),
}));

vi.mock("@/features/live-game-session/api/live-session-api", async (load) => ({
  ...(await load<
    typeof import("@/features/live-game-session/api/live-session-api")
  >()),
  ...api,
}));

/**
 * The room that replaced team creation.
 *
 * Nobody builds a team here: the two sides exist, named by colour, and the host
 * only moves people across and says go. So what these hold is the part that
 * makes that replacement safe — that starting is never blocked, that a side with
 * nobody in it still reads as a side, and that «قسّمهم لي» sends its moves one
 * at a time, because each one invalidates the revision the next one needs.
 */
type Player = {
  id: string;
  displayName: string;
  teamId?: string;
  avatarKey?: string;
};

const snapshot = (players: Player[], actions = ["begin"]) =>
  ({
    sessionId: "s1",
    revision: 7,
    status: "waiting",
    availableActions: actions,
    teams: [
      { id: "team-blue", name: "الأزرق", active: true },
      { id: "team-red", name: "الأحمر", active: true },
    ],
    participants: [
      { id: "host", displayName: "المضيف", role: "controller", connected: true },
      ...players.map((player) => ({
        role: "team-player",
        ready: false,
        connected: true,
        presence: "connected",
        ...player,
      })),
    ],
  }) as unknown as LiveSessionSnapshot;

const command = vi.fn();

function mount(players: Player[], actions?: string[], match?: unknown) {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <LiveSessionContext.Provider
        value={
          {
            snapshot: { ...snapshot(players, actions), match },
            connection: "connected",
            command,
          } as unknown as React.ContextType<typeof LiveSessionContext>
        }
      >
        <WaitingRoom />
      </LiveSessionContext.Provider>
    </QueryClientProvider>,
  );
}

describe("the waiting room", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getJoinAccess.mockResolvedValue({
      joinCode: "YQ6WBTN",
      enabled: true,
      assignmentPolicy: "explicit",
      createdAt: "2026-01-01T00:00:00.000Z",
      expiresAt: "2026-01-01T02:00:00.000Z",
    });
    api.createJoinAccess.mockResolvedValue({
      joinCode: "NEWCODE",
      enabled: true,
      assignmentPolicy: "explicit",
      createdAt: "2026-01-01T00:00:00.000Z",
      expiresAt: "2026-01-01T02:00:00.000Z",
    });
  });

  // The row's own rules are in room-scopes.test.tsx.
  it("stands the Match's Worlds between the two sides and the way in", () => {
    const occurrences = ["w1", "w2", "w3"].map((worldId, occurrenceIndex) => ({
      occurrenceIndex,
      worldId,
      worldName: worldId,
      selectedScopeIds: [],
      selectedScopes: [],
    }));
    mount([], undefined, {
      revision: 1,
      availableActions: [],
      unified: { occurrences },
    });
    const row = screen.getByTestId("room-scopes");
    expect(within(row).getAllByTestId("room-world")).toHaveLength(3);
    const follows = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(
      row.compareDocumentPosition(screen.getByTestId("waiting-room-start")) &
        follows,
    ).toBeTruthy();
    expect(
      screen.getByTestId("waiting-room-qr").compareDocumentPosition(row) &
        follows,
    ).toBeTruthy();
  });

  it("shows the code so the room can join", async () => {
    mount([]);
    await waitFor(() =>
      expect(screen.getByTestId("waiting-room-qr")).toHaveAttribute(
        "data-join-code",
        "YQ6WBTN",
      ),
    );
  });

  // The regression that shipped: the unified setup flow issues no join code,
  // so the server answered with nothing and the one screen whose job is to let
  // people in had no way in. The room issues its own rather than making every
  // caller remember.
  it("issues a code when the session has none, and shows it", async () => {
    api.getJoinAccess.mockResolvedValue(null);
    mount([]);
    await waitFor(() =>
      expect(screen.getByTestId("waiting-room-qr")).toHaveAttribute(
        "data-join-code",
        "NEWCODE",
      ),
    );
    expect(api.createJoinAccess).toHaveBeenCalledTimes(1);
  });

  it("never issues a second code for a session that already has one", async () => {
    mount([]);
    await waitFor(() =>
      expect(screen.getByTestId("waiting-room-qr")).toHaveAttribute(
        "data-join-code",
        "YQ6WBTN",
      ),
    );
    expect(api.createJoinAccess).not.toHaveBeenCalled();
  });

  // A kicked player stays in the snapshot so a recap can still name them. The
  // room forgot to drop them, so they sat on the host's screen with a kick
  // button whose only possible answer was PARTICIPANT_REMOVED.
  it("drops a player the host already kicked", () => {
    mount([
      { id: "p1", displayName: "ريم", teamId: "team-blue" },
      {
        id: "p2",
        displayName: "سعد",
        teamId: "team-blue",
        presence: "removed",
      } as never,
    ]);
    // The name also appears in the side's captain picker; the row is what counts.
    expect(screen.getByTestId("waiting-room-player").textContent).toContain("ريم");
    // Gone from the row *and* from the captain picker.
    expect(screen.queryByText("سعد")).not.toBeInTheDocument();
    expect(screen.getAllByTestId("waiting-room-player")).toHaveLength(1);
  });

  // Batch 3 (owner, 2026-12-18): a match needs somebody on each side, so the
  // button waits and says for whom, instead of «نبدأ واللي يتأخر يلحقنا».
  it("waits for a player on each side, and says which", () => {
    mount([]);
    expect(screen.getByTestId("waiting-room-start")).toBeDisabled();
    expect(screen.getByTestId("waiting-room-start").textContent).toBe(
      "ننتظر أول لاعب",
    );
  });

  it("names the side that still has nobody", () => {
    mount([{ id: "p1", displayName: "ريم", teamId: "team-blue" }]);
    const start = screen.getByTestId("waiting-room-start");
    expect(start).toBeDisabled();
    expect(start.textContent).toBe("ننتظر لاعب من الأحمر");
  });

  const BOTH_SIDES = [
    { id: "p1", displayName: "ريم", teamId: "team-blue" },
    { id: "p2", displayName: "سعد", teamId: "team-red" },
  ];

  it("begins once both sides have somebody", async () => {
    mount(BOTH_SIDES);
    const start = screen.getByTestId("waiting-room-start");
    expect(start).not.toBeDisabled();
    expect(start.textContent).toBe("ابدأ المباراة");
    await userEvent.click(start);
    expect(command).toHaveBeenCalledWith("begin", {});
  });

  it("keeps waiting for a side whose only player was kicked", () => {
    mount([
      BOTH_SIDES[0],
      { ...BOTH_SIDES[1], presence: "removed" } as never,
    ]);
    expect(screen.getByTestId("waiting-room-start").textContent).toBe(
      "ننتظر لاعب من الأحمر",
    );
  });

  it("falls back to start for a session the older flow already made ready", async () => {
    mount(BOTH_SIDES, ["start", "cancel"]);
    await userEvent.click(screen.getByTestId("waiting-room-start"));
    expect(command).toHaveBeenCalledWith("start", {});
  });

  it("has nothing to press when the session offers no way to start", () => {
    mount(BOTH_SIDES, ["cancel"]);
    expect(screen.getByTestId("waiting-room-start")).toBeDisabled();
  });

  it("names an empty side instead of hiding it", () => {
    mount([{ id: "p1", displayName: "ريم", teamId: "team-blue" }]);
    expect(screen.getByText("الأحمر")).toBeInTheDocument();
    expect(screen.getByTestId("waiting-room-empty-side")).toHaveTextContent(
      "ننتظر أول لاعب",
    );
  });

  it("leaves the host out of the teams", () => {
    mount([{ id: "p1", displayName: "ريم", teamId: "team-blue" }]);
    expect(screen.getAllByTestId("waiting-room-player")).toHaveLength(1);
    expect(screen.queryByText("المضيف")).not.toBeInTheDocument();
  });

  it("moves a player across", async () => {
    api.assignParticipantTeam.mockResolvedValue({ revision: 8 });
    mount([{ id: "p1", displayName: "ريم", teamId: "team-blue" }]);
    await userEvent.click(screen.getByRole("button", { name: "خيارات ريم" }));
    await userEvent.click(
      screen.getByRole("button", { name: "انقله للفريق الثاني" }),
    );
    await waitFor(() =>
      expect(api.assignParticipantTeam).toHaveBeenCalledWith(
        "s1",
        "p1",
        "team-red",
        7,
      ),
    );
  });

  it("splits them one request at a time, each on the revision the last returned", async () => {
    let revision = 7;
    api.assignParticipantTeam.mockImplementation(async () => {
      revision += 1;
      return { revision };
    });
    mount([
      { id: "p1", displayName: "ريم", teamId: "team-blue" },
      { id: "p2", displayName: "سعد", teamId: "team-blue" },
      { id: "p3", displayName: "نورة", teamId: "team-blue" },
      { id: "p4", displayName: "فهد", teamId: "team-blue" },
    ]);
    await userEvent.click(screen.getByTestId("waiting-room-split"));
    await waitFor(() =>
      expect(api.assignParticipantTeam).toHaveBeenCalledTimes(2),
    );
    // Sending both on revision 7 would have the server reject the second.
    expect(api.assignParticipantTeam.mock.calls[0][3]).toBe(7);
    expect(api.assignParticipantTeam.mock.calls[1][3]).toBe(8);
  });

  it("offers no split to a room of one", () => {
    mount([{ id: "p1", displayName: "ريم", teamId: "team-blue" }]);
    expect(screen.queryByTestId("waiting-room-split")).not.toBeInTheDocument();
  });

  it("offers a side to whoever never picked one", async () => {
    api.assignParticipantTeam.mockResolvedValue({ revision: 8 });
    mount([{ id: "p1", displayName: "ريم" }]);
    expect(screen.getByTestId("waiting-room-unplaced")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "حط ريم في الأحمر" }),
    );
    await waitFor(() =>
      expect(api.assignParticipantTeam).toHaveBeenCalledWith(
        "s1",
        "p1",
        "team-red",
        7,
      ),
    );
  });

  // The host is the one who has to explain this to a room full of people, so
  // the server's own reason is what they get. A generic shrug sent everybody
  // guessing — including us.
  it("shows the server's own reason when an action is refused", async () => {
    api.assignParticipantTeam.mockRejectedValue(
      Object.assign(new Error("Request failed"), {
        isAxiosError: true,
        response: { data: { message: "الجلسة تغيّرت، حدّث الصفحة" } },
      }),
    );
    mount([{ id: "p1", displayName: "ريم", teamId: "team-blue" }]);
    await userEvent.click(screen.getByRole("button", { name: "خيارات ريم" }));
    await userEvent.click(
      screen.getByRole("button", { name: "انقله للفريق الثاني" }),
    );
    await waitFor(() =>
      expect(screen.getByTestId("waiting-room-failure").textContent).toContain(
        "الجلسة تغيّرت، حدّث الصفحة",
      ),
    );
  });

  it("falls back to a plain sentence when the server gives no reason", async () => {
    api.removeLiveParticipant.mockRejectedValue(new Error("boom"));
    mount([{ id: "p1", displayName: "ريم", teamId: "team-blue" }]);
    await userEvent.click(screen.getByRole("button", { name: "خيارات ريم" }));
    await userEvent.click(
      screen.getByRole("button", { name: "طلّعه من الغرفة" }),
    );
    await waitFor(() =>
      expect(screen.getByTestId("waiting-room-failure").textContent).toContain(
        "boom",
      ),
    );
  });
});
