import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MatchShell } from "@/features/live-game-session/match/components/match-shell";
import type { MatchActor } from "@/features/live-game-session/match/types";

vi.mock("next/navigation", () => ({
  usePathname: () => "/matches/session-1",
  useParams: () => ({ sessionId: "session-1" }),
}));
vi.mock("@/features/match-setup", () => ({
  adjustUnifiedMatchScore: vi.fn(),
  armUnifiedMatchDouble: vi.fn(),
  switchUnifiedMatchTurn: vi.fn(),
}));
// The backdrop asks the catalog for the World's planet; there is no server here.
let catalog: Array<{ id: string; slug: string }> = [];
// The board's QR asks the server for the room's code; not what this file tests.
vi.mock(
  "@/features/live-game-session/match/components/board-late-join",
  () => ({ BoardLateJoin: () => null }),
);
vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  usePlayableWorlds: () => ({ data: catalog }),
}));

/**
 * While the challenge lobby shows, the whole page is the lobby's (white with
 * rays in the World's colour) and the Match header lies clear over it.
 * Anywhere else the header keeps its white strip and there is no lobby page.
 */

let wide = true;
beforeEach(() => {
  wide = true;
  catalog = [];
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: query.includes("min-width") ? wide : false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

function show({
  actor = "controller",
  stage = "preflight",
  challengeKey = "read-your-opponent",
}: {
  actor?: MatchActor;
  stage?: string;
  challengeKey?: string;
} = {}) {
  const snapshot = {
    sessionId: "session-1",
    status: "active",
    revision: 3,
    teams: [
      { id: "team-1", name: "فريق 1" },
      { id: "team-2", name: "فريق 2" },
    ],
    participants: [],
    match: {
      revision: 2,
      stage: { key: stage },
      availableActions: [],
      standings: [
        { teamId: "team-1", name: "فريق 1", displayTotal: 0 },
        { teamId: "team-2", name: "فريق 2", displayTotal: 0 },
      ],
      scoring: { matchTotals: [] },
      unified: {
        selectingTeamId: "team-2",
        preflight: {
          worldId: "world-games",
          challengeKey,
          selectingTeamId: "team-2",
          requiresPhones: true,
          teams: [],
        },
      },
    },
  };
  render(
    <LiveSessionContext.Provider value={{ snapshot, resync: vi.fn() } as never}>
      <MatchShell actor={actor}>
        <div>stage</div>
      </MatchShell>
    </LiveSessionContext.Provider>,
  );
}

function expectNavy(navy: boolean) {
  const header = screen.getByTestId("match-header");
  // «VS» takes the page's own text colour: ink on white, light on charcoal.
  expect(screen.getByTestId("hud-vs").className).toContain(
    "text-[color:var(--look-on-soft)]",
  );
  if (navy) {
    expect(header).toHaveAttribute("data-on-navy", "true");
    expect(header.className).toContain("bg-transparent");
    expect(header.className).not.toContain("bg-white");
    expect(screen.getByTestId("challenge-lobby-backdrop")).toBeInTheDocument();
  } else {
    expect(header).not.toHaveAttribute("data-on-navy");
    expect(header.className).toContain("bg-white");
    expect(header.className).not.toContain("bg-transparent");
    expect(screen.queryByTestId("challenge-lobby-backdrop")).toBeNull();
  }
}

describe("the Match shell around the challenge lobby", () => {
  it("clears the header over a navy page while the lobby shows", () => {
    show();
    expectNavy(true);
  });

  it("lights the page in the World's colour, found by its slug", () => {
    catalog = [{ id: "world-games", slug: "music" }];
    show();
    const backdrop = screen.getByTestId("challenge-lobby-backdrop");
    expect(backdrop).toHaveAttribute("data-glow", "#14496B");
    const page = backdrop.querySelector<HTMLElement>("[data-look-stage]")!;
    expect(page.style.getPropertyValue("--look-glow")).toBe("#14496B");
  });

  it("lights a World with no colour of its own in the games' purple", () => {
    catalog = [{ id: "world-games", slug: "no-such-world" }];
    show();
    expect(screen.getByTestId("challenge-lobby-backdrop")).toHaveAttribute(
      "data-glow",
      "#4A2A9E",
    );
  });

  it("keeps the white header for a challenge not in the lobby's list", () => {
    show({ challengeKey: "rakkibha" });
    expectNavy(false);
  });

  it("keeps the white header under 1024px", () => {
    wide = false;
    show();
    expectNavy(false);
  });

  it("gives the board the charcoal page, and never the lobby's backdrop", () => {
    show({ stage: "board" });
    expect(screen.getByTestId("match-header").className).toContain(
      "bg-transparent",
    );
    expect(screen.queryByTestId("challenge-lobby-backdrop")).toBeNull();
  });

  it.each(["participant", "shared-screen"] as const)(
    "keeps the white header on the %s screen",
    (actor) => {
      show({ actor });
      expectNavy(false);
    },
  );
});
