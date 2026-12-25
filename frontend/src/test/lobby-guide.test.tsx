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

// No steps and no share buttons on the TV: a title, a line, and a small code
// for whoever cannot scan.
describe("the join card", () => {
  it.each([
    ["nobody in", []],
    ["somebody in", [{ teamId: "blue" }]],
    ["only a removed player", [{ teamId: "blue", presence: "removed" }]],
  ])("says the same with %s", async (_, players) => {
    render(room(players as Player[]));
    expect(
      await screen.findByRole("heading", { name: "يلا ادخلوا" }),
    ).toBeInTheDocument();
    expect(screen.getByText("كل واحد يمسح باركود فريقه")).toBeInTheDocument();
    expect(screen.queryByText(/باقي أحد|امسحوا/)).not.toBeInTheDocument();
  });

  it("words the line for the one QR that asks for the team", async () => {
    render(room([]));
    const card = await screen.findByRole("region", { name: "الانضمام" });
    expect(card).toHaveTextContent("كل واحد يمسح الباركود ويختار فريقه");
  });

  it("never writes the site's address", async () => {
    render(room([]));
    await screen.findByTestId("waiting-room-code");
    expect(screen.getByTestId("waiting-room")).not.toHaveTextContent(
      /playakwaan|افتحوا|واكتبوا/,
    );
  });

  it("keeps the code small beside the start button, in one font", async () => {
    render(room([]));
    const code = await screen.findByTestId("waiting-room-code");
    const bar = screen.getByTestId("waiting-room-start").closest(
      "[data-testid=waiting-room-bar]",
    );
    expect(bar).toContainElement(code);
    expect(bar).toHaveTextContent("ما ضبط الباركود؟");
    // The numbers' face has no letters, so a code in it is drawn in two.
    expect(code.className).toContain("font-question");
    expect(code.className).not.toContain("look-number-font");
    expect(code.className).toContain("min-h-11");
  });

  it.each(["waiting-room-code", "waiting-room-code-phone"])(
    "a tap on %s copies the code",
    async (id) => {
      render(room([]));
      const code = await screen.findByTestId(id);
      expect(code).toHaveAccessibleName("انسخ كود الغرفة YQ6WBTN");
      fireEvent.click(code);
      await waitFor(() => expect(copy).toHaveBeenCalledWith("YQ6WBTN"));
    },
  );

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
