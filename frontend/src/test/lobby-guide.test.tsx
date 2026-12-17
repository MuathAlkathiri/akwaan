import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { WaitingRoom } from "@/features/live-game-session/components/waiting-room";

/** The waiting room, explained by its own state. */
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

const states = () =>
  [1, 2, 3].map(
    (step) => screen.getByTestId(`lobby-step-${step}`).dataset.state,
  );

beforeEach(() => {
  copy.mockClear();
});

describe("the steps under the QR", () => {
  it("lights each step from what is happening in the room", () => {
    const view = render(room([]));
    expect(states()).toEqual(["current", "next", "next"]);
    view.rerender(room([{ teamId: "blue" }]));
    expect(states()).toEqual(["done", "current", "next"]);
    view.rerender(room([{ teamId: "blue" }, { teamId: "red" }]));
    expect(states()).toEqual(["done", "done", "current"]);
    expect(screen.getByTestId("waiting-room-start")).toHaveTextContent(
      "ابدأ المباراة",
    );
  });

  it("does not count a removed player, as the start button does not", () => {
    const view = render(room([{ teamId: "blue", presence: "removed" }]));
    expect(states()).toEqual(["current", "next", "next"]);
    view.rerender(
      room([{ teamId: "blue" }, { teamId: "red", presence: "removed" }]),
    );
    expect(states()).toEqual(["done", "current", "next"]);
    expect(screen.getByTestId("waiting-room-start")).not.toHaveTextContent(
      "ابدأ المباراة",
    );
  });

  it("is always there and keeps its shape from an empty room to four players", () => {
    const players = ["blue", "red", "blue", "red"].map((teamId) => ({
      teamId,
    }));
    const view = render(room([]));
    const steps = screen.getByTestId("lobby-steps");
    const shape = () =>
      Array.from(steps.children, (step) => step.textContent?.replace(/^\d/, ""));
    const empty = shape();
    for (let count = 1; count <= 4; count += 1) {
      view.rerender(room(players.slice(0, count)));
      // The same element, not a new one: nothing was taken away and redrawn.
      expect(screen.getByTestId("lobby-steps")).toBe(steps);
      expect(shape()).toEqual(empty);
    }
  });

  it("has no guide to open or close, and no second share button", async () => {
    render(room([]));
    await screen.findByTestId("waiting-room-whatsapp-invite");
    expect(screen.getByTestId("waiting-room-copy-invite")).toHaveTextContent(
      "انسخ الرابط",
    );
    expect(screen.queryByText("؟")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("كيف نبدأ؟")).not.toBeInTheDocument();
    expect(screen.queryByText("شارك رابط الغرفة")).not.toBeInTheDocument();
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
