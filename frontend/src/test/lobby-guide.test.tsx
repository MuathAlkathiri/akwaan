import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { WaitingRoom } from "@/features/live-game-session/components/waiting-room";

/** The waiting room, explained to a host who has never opened one. */
const copy = vi.hoisted(() => vi.fn(async (_: string) => true));

vi.mock("@/lib/share", async (load) => ({
  ...(await load<typeof import("@/lib/share")>()),
  copyToClipboard: copy,
}));
vi.mock("@/features/live-game-session/api/live-session-api", async (load) => ({
  ...(await load<
    typeof import("@/features/live-game-session/api/live-session-api")
  >()),
  getJoinAccess: async () => ({ joinCode: "YQ6WBTN", enabled: true }),
}));

type Player = { teamId?: string; presence?: string };

const room = (players: Player[]) => (
  <QueryClientProvider client={new QueryClient()}>
    <LiveSessionContext.Provider
      value={
        {
          snapshot: {
            sessionId: "s1",
            revision: 1,
            status: "waiting",
            availableActions: ["begin"],
            teams: [
              { id: "blue", name: "الأزرق", active: true },
              { id: "red", name: "الأحمر", active: true },
            ],
            participants: [
              { id: "host", displayName: "المضيف", role: "controller" },
              ...players.map((player, index) => ({
                id: `p${index}`,
                displayName: `لاعب ${index}`,
                role: "team-player",
                connected: true,
                presence: "connected",
                ...player,
              })),
            ],
          },
          connection: "connected",
          command: vi.fn(),
        } as unknown as React.ContextType<typeof LiveSessionContext>
      }
    >
      <WaitingRoom />
    </LiveSessionContext.Provider>
  </QueryClientProvider>
);

const lit = () =>
  [1, 2, 3].map(
    (step) => screen.getByTestId(`lobby-guide-step-${step}`).dataset.lit,
  );

beforeEach(() => {
  window.localStorage.clear();
  copy.mockClear();
});

describe("the host guide", () => {
  it("opens by itself the first time, then waits behind «؟»", () => {
    const first = render(room([]));
    expect(screen.getByTestId("lobby-guide")).toBeInTheDocument();
    expect(screen.queryByTestId("lobby-guide-open")).not.toBeInTheDocument();
    first.unmount();

    render(room([]));
    expect(screen.queryByTestId("lobby-guide")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("lobby-guide-open"));
    expect(screen.getByTestId("lobby-guide")).toBeInTheDocument();
  });

  it("can be closed and reopened", () => {
    render(room([]));
    fireEvent.click(screen.getByTestId("lobby-guide-close"));
    expect(screen.queryByTestId("lobby-guide")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("lobby-guide-open"));
    expect(screen.getByTestId("lobby-guide")).toBeInTheDocument();
  });

  it("lights each step from what is happening in the room", () => {
    const view = render(room([]));
    expect(lit()).toEqual(["true", "false", "false"]);
    view.rerender(room([{ teamId: "blue" }]));
    expect(lit()).toEqual(["true", "true", "false"]);
    view.rerender(room([{ teamId: "blue" }, { teamId: "red" }]));
    expect(lit()).toEqual(["true", "true", "true"]);
    expect(screen.getByTestId("waiting-room-start")).toHaveTextContent(
      "ابدأ المباراة",
    );
  });

  it("does not count a removed player, as the start button does not", () => {
    const view = render(room([{ teamId: "blue", presence: "removed" }]));
    expect(lit()).toEqual(["true", "false", "false"]);
    view.rerender(
      room([{ teamId: "blue" }, { teamId: "red", presence: "removed" }]),
    );
    expect(lit()).toEqual(["true", "true", "false"]);
    expect(screen.getByTestId("waiting-room-start")).not.toHaveTextContent(
      "ابدأ المباراة",
    );
  });
});

describe("a room opened on a phone", () => {
  it("copies this screen's link, not the players' invite", async () => {
    render(room([]));
    const line = screen.getByTestId("lobby-big-screen");
    expect(line).toHaveTextContent(
      "افتح هالرابط على التلفزيون أو اللابتوب عشان يشوفه الكل",
    );
    // jsdom has no viewport to test against: the class is the rule.
    expect(line).toHaveClass("md:hidden");
    fireEvent.click(screen.getByTestId("lobby-copy-screen-link"));
    await waitFor(() =>
      expect(screen.getByTestId("lobby-copy-screen-link")).toHaveTextContent(
        "تم النسخ",
      ),
    );
    expect(copy).toHaveBeenCalledWith(`${window.location.origin}/matches/s1`);
  });
});
