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
  if (navy) {
    expect(header).toHaveAttribute("data-on-navy", "true");
    expect(header.className).toContain("bg-transparent");
    expect(header.className).not.toContain("bg-white");
    expect(screen.getByTestId("challenge-lobby-backdrop")).toBeInTheDocument();
    expect(screen.getByTestId("hud-vs").className).toContain("text-[#7A5E1E]");
  } else {
    expect(header).not.toHaveAttribute("data-on-navy");
    expect(header.className).toContain("bg-white");
    expect(header.className).not.toContain("bg-transparent");
    expect(screen.queryByTestId("challenge-lobby-backdrop")).toBeNull();
    expect(screen.getByTestId("hud-vs").className).not.toContain(
      "text-[#7A5E1E]",
    );
  }
}

describe("the Match shell around the challenge lobby", () => {
  it("clears the header over a navy page while the lobby shows", () => {
    show();
    expectNavy(true);
  });

  it("draws the rays in the World's colour, found by its slug", () => {
    catalog = [{ id: "world-games", slug: "music" }];
    show();
    const backdrop = screen.getByTestId("challenge-lobby-backdrop");
    expect(backdrop).toHaveAttribute("data-world-ray", "#DAF1FF");
    expect(backdrop.style.getPropertyValue("--world-ray")).toBe("#DAF1FF");
  });

  it("draws the shared World rays, centred behind the ticket", () => {
    catalog = [{ id: "world-games", slug: "music" }];
    show();
    const rays = screen.getByTestId("challenge-lobby-rays");
    expect(rays).toHaveAttribute("data-world-ray", "#DAF1FF");
    expect(rays.style.backgroundImage).toContain("at 59% 62%");
    expect(rays.style.backgroundImage).toContain("0deg 15deg");
    expect(rays.style.backgroundImage).toContain("15deg 30deg");
  });

  it("draws a World with no colour of its own in the lavender", () => {
    catalog = [{ id: "world-games", slug: "test" }];
    show();
    expect(screen.getByTestId("challenge-lobby-backdrop")).toHaveAttribute(
      "data-world-ray",
      "#EFEAFC",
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

  it("keeps the white header off the preflight", () => {
    show({ stage: "board" });
    expectNavy(false);
  });

  it.each(["participant", "shared-screen"] as const)(
    "keeps the white header on the %s screen",
    (actor) => {
      show({ actor });
      expectNavy(false);
    },
  );
});
