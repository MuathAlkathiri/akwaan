import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { WaitingRoom } from "@/features/live-game-session/components/waiting-room";
import { OpenOnSecondScreen } from "@/features/live-game-session/components/room-header";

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

beforeEach(() => {
  copy.mockClear();
});

// Batch 3 («مرجع باقي الدفعات», RoomEmpty/RoomFill): no steps and no share
// buttons on the TV — the QR card says «امسحوا وادخلوا», and the header says
// «افتحها على شاشة ثانية».
describe("the join card", () => {
  it("asks the room to scan, then whoever is left", async () => {
    const view = render(room([]));
    expect(await screen.findByRole("heading", { name: "امسحوا وادخلوا" })).toBeInTheDocument();
    view.rerender(room([{ teamId: "blue" }]));
    expect(screen.getByRole("heading", { name: "باقي أحد؟ امسحوا" })).toBeInTheDocument();
  });

  it("does not count a removed player", async () => {
    render(room([{ teamId: "blue", presence: "removed" }]));
    expect(await screen.findByRole("heading", { name: "امسحوا وادخلوا" })).toBeInTheDocument();
  });

  it("has no share buttons and no guide", async () => {
    render(room([]));
    await screen.findByTestId("waiting-room-code");
    expect(screen.queryByTestId("waiting-room-whatsapp-invite")).not.toBeInTheDocument();
    expect(screen.queryByTestId("waiting-room-copy-invite")).not.toBeInTheDocument();
    expect(screen.queryByTestId("lobby-step-1")).not.toBeInTheDocument();
  });
});

describe("a room opened on a phone or a laptop", () => {
  it("copies this screen's link, not the players' invite", async () => {
    render(
      <LiveSessionContext.Provider
        value={
          {
            snapshot: { sessionId: "s1" },
          } as unknown as React.ContextType<typeof LiveSessionContext>
        }
      >
        <OpenOnSecondScreen />
      </LiveSessionContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "افتحها على شاشة ثانية" }));
    await waitFor(() =>
      expect(copy).toHaveBeenCalledWith(`${window.location.origin}/matches/s1`),
    );
  });
});
