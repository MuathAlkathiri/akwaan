import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { InviteCodeContext } from "@/features/live-game-session/components/invite-friends";
import { ParticipantMatchView } from "@/features/live-game-session/match/views";
import { miniSnapshot } from "./mini-match-fixture";

/** The room of a mini match: the real one, on two phones. */
const api = vi.hoisted(() => ({
  getJoinAccess: vi.fn(),
  createJoinAccess: vi.fn(),
}));
vi.mock("@/features/live-game-session/api/live-session-api", async (load) => ({
  ...(await load<
    typeof import("@/features/live-game-session/api/live-session-api")
  >()),
  ...api,
}));
vi.mock("@/features/match-setup/api/setup-content-check", () => ({
  useScopeAvailability: (ids: string[]) => {
    if (ids.length) throw new Error("this read needs an account");
    return { data: undefined };
  },
}));
vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  usePlayableWorlds: () => ({
    data: [{ id: "w1", slug: "test", name: "عالم كرة القدم" }],
  }),
  usePlayableScopes: () => ({
    isSuccess: true,
    data: [1, 2, 3, 4, 5].map((n) => ({
      id: `s${n}`,
      worldId: "w1",
      name: `نطاق ${n}`,
      slug: `s${n}`,
      sortOrder: n,
      readyContentItemCount: 3,
      usableSlots: [
        {
          slotKey: "slot_1",
          challengeTypeSlug: "bomb",
          family: "shared",
          displayName: "القنبلة",
          sortOrder: 0,
        },
      ],
    })),
  }),
}));

const begin = vi.fn(async () => undefined);
const command = vi.fn();
function mount(
  who: "p1" | "p2",
  over: Parameters<typeof miniSnapshot>[0] = {},
) {
  const snapshot = miniSnapshot({ status: "waiting", ...over });
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <LiveSessionContext.Provider
        value={
          {
            snapshot,
            connection: "connected",
            snapshotReceivedAtMs: Date.now(),
            command,
            chooseOwnTeam: vi.fn(),
            miniMatch: { begin, changeScopes: vi.fn(), finish: vi.fn(), end: vi.fn() },
          } as never
        }
      >
        <LiveSessionClockContext.Provider value={Date.now()}>
          <InviteCodeContext.Provider value="ABC1234">
            <ParticipantMatchView participantId={who} />
          </InviteCodeContext.Provider>
        </LiveSessionClockContext.Provider>
      </LiveSessionContext.Provider>
    </QueryClientProvider>,
  );
}
beforeEach(() => {
  vi.clearAllMocks();
});

const HOST_ONLY = [
  "waiting-room-split",
  "waiting-room-qr",
  "waiting-room-team-qr",
];

describe("the first player's room", () => {
  it("is the waiting room, with one link for the friend", () => {
    mount("p1", { friend: false });
    // Drawn for the dark page, so it stands on one.
    expect(screen.getByTestId("waiting-room").closest("[data-look-stage]"))
      .not.toBeNull();
    expect(screen.getByTestId("invite-friends")).toHaveTextContent(
      "أرسل الرابط لخويك",
    );
    const start = screen.getByTestId("waiting-room-start");
    expect(start).toHaveTextContent("ننتظر خويك");
    expect(start).toBeDisabled();
  });

  it("asks nothing that needs an account", () => {
    mount("p1");
    expect(api.getJoinAccess).not.toHaveBeenCalled();
    expect(api.createJoinAccess).not.toHaveBeenCalled();
  });

  it("has none of the host's tools for a room of teams", () => {
    mount("p1");
    for (const id of HOST_ONLY) expect(screen.queryByTestId(id)).toBeNull();
    expect(screen.queryByRole("button", { name: /خيارات/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /قائد/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /عدّل|غيّر اسم/ })).toBeNull();
    expect(screen.queryByTestId("captain-badge")).toBeNull();
  });

  it("shows the World and lets the first player change its Scopes", () => {
    mount("p1");
    expect(screen.getByTestId("room-world")).toHaveTextContent(
      "عالم كرة القدم",
    );
    expect(screen.getByRole("button", { name: /غيّر نطاقات/ })).toBeEnabled();
  });

  it("begins with this player's own credential once both are in", async () => {
    mount("p1");
    // More may still come, by the same link; the start is the first button.
    expect(screen.getByTestId("invite-friends")).toHaveTextContent(
      /^أرسل الرابط$/,
    );
    const start = screen.getByTestId("waiting-room-start");
    expect(start).toHaveTextContent("ابدأ المباراة");
    fireEvent.click(start);
    await waitFor(() => expect(begin).toHaveBeenCalledTimes(1));
    expect(command).not.toHaveBeenCalled();
  });
});

describe("the friend's phone", () => {
  it("waits on the player who opened the room, not on a screen", () => {
    mount("p2");
    const wait = screen.getByTestId("join-wait");
    expect(wait).toHaveTextContent("البداية عند نورة");
    expect(wait).not.toHaveTextContent("الشاشة");
    expect(screen.queryByTestId("invite-friends")).toBeNull();
    expect(screen.queryByTestId("join-wait-switch")).toBeNull();
  });
});

describe("the bar at the top", () => {
  it.each(["p1", "p2"] as const)("is %s's own name, with no team", (who) => {
    mount(who);
    const bar = screen.getByTestId("mobile-shell-team");
    expect(bar).toHaveTextContent(who === "p1" ? "نورة" : "فهد");
    expect(bar).not.toHaveTextContent("أنت مع");
  });
});

describe("a room with a TV", () => {
  it("still gives every phone the same wait", () => {
    mount("p1", { screens: "tv" });
    expect(screen.queryByTestId("waiting-room")).toBeNull();
    expect(screen.getByTestId("join-wait")).toHaveTextContent(
      "ننتظر الباقين، والمباراة تبدأ من الشاشة",
    );
    expect(screen.getByTestId("mobile-shell-team")).toHaveTextContent(
      "أنت مع نورة",
    );
  });
});
