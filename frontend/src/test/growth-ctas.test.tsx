import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildWhatsAppUrl, extractJoinCode, shareOrCopy } from "@/lib/share";
import { HowToPlayHero } from "@/features/how-to-play/components/how-to-play-hero";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { UnifiedMatchComplete } from "@/features/live-game-session/match/components/unified-match-complete";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";

const nav = vi.hoisted(() => ({
  push: vi.fn(),
}));

const catalog = vi.hoisted(() => ({
  worlds: [
    {
      id: "w-1",
      name: "كرة القدم",
      slug: "football",
      sortOrder: 1,
      scopeCount: 4,
      challengeConfigurationCount: 4,
      playable: true,
    },
    {
      id: "w-2",
      name: "الأنمي",
      slug: "anime",
      sortOrder: 2,
      scopeCount: 4,
      challengeConfigurationCount: 4,
      playable: true,
    },
    {
      id: "w-3",
      name: "الألعاب",
      slug: "video-games",
      sortOrder: 3,
      scopeCount: 4,
      challengeConfigurationCount: 4,
      playable: true,
    },
  ],
  fetchWorlds: vi.fn(),
  fetchScopes: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push }),
  usePathname: () => "/",
}));

vi.mock("@/features/worlds/api/player-catalog.api", () => ({
  fetchPlayableWorlds: () => catalog.fetchWorlds(),
  fetchPlayableWorld: vi.fn(),
  fetchPlayableScopes: (worldId: string) => catalog.fetchScopes(worldId),
}));

vi.mock("@/features/worlds/api/world-remaining", () => ({
  useWorldRemaining: () => ({ data: undefined }),
}));

vi.mock("@/features/entitlements/components/launch-allowance", () => ({
  LaunchAllowance: () => null,
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({
    user: null,
    isAdmin: false,
    isAuthenticated: false,
    logout: vi.fn(),
  }),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

import { JoinByCodeLink } from "@/features/worlds/components/home/join-by-code-link";
import { WorldsHome } from "@/features/worlds/components/worlds-home";

function makeClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
}

function completedMatchSnapshot(): LiveSessionSnapshot {
  return {
    sessionId: "sess-1",
    revision: 12,
    status: "completed",
    availableActions: [],
    teams: [
      { id: "team-a", name: "الأزرق", active: true },
      { id: "team-b", name: "الأحمر", active: true },
    ],
    participants: [],
    match: {
      stage: "match_complete",
      result: { winnerTeamId: "team-a", tie: false },
      standings: [
        { teamId: "team-a", name: "الأزرق", displayTotal: 7, signedTotal: 7 },
        { teamId: "team-b", name: "الأحمر", displayTotal: 5, signedTotal: 5 },
      ],
      scoring: {
        matchTotals: [
          { teamId: "team-a", displayTotal: 7, signedTotal: 7 },
          { teamId: "team-b", displayTotal: 5, signedTotal: 5 },
        ],
      },
      unified: {
        occurrences: [
          {
            occurrenceIndex: 0,
            worldId: "w-1",
            worldName: "كرة القدم",
            subtotals: [
              { teamId: "team-a", displayTotal: 3, signedTotal: 3 },
              { teamId: "team-b", displayTotal: 1, signedTotal: 1 },
            ],
          },
        ],
        board: {
          completedPositionCount: 12,
          totalPositionCount: 12,
          positions: [
            {
              positionKey: "0-0",
              occurrenceIndex: 0,
              status: "completed",
              challengeName: "القنبلة",
            },
          ],
        },
      },
    },
  } as unknown as LiveSessionSnapshot;
}

describe("share and join helpers", () => {
  it("extracts join codes from raw text or full invite URLs", () => {
    expect(extractJoinCode("  yq6w-btn  ")).toBe("YQ6WBTN");
    expect(
      extractJoinCode("https://playakwaan.com/join/live-session/ab12cd?src=wa"),
    ).toBe("AB12CD");
    expect(extractJoinCode("   ")).toBe("");
  });

  it("builds a direct WhatsApp share URL and falls back to clipboard when Web Share is unavailable", async () => {
    expect(buildWhatsAppUrl("يلا نلعب")).toBe(
      `https://wa.me/?text=${encodeURIComponent("يلا نلعب")}`,
    );

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const outcome = await shareOrCopy({
      title: "أكوان",
      text: "تعالوا نلعب",
      url: "https://playakwaan.com",
    });

    expect(outcome).toBe("copied");
    expect(writeText).toHaveBeenCalledWith(
      "تعالوا نلعب\nhttps://playakwaan.com",
    );
  });
});

describe("staging growth CTAs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    catalog.fetchWorlds.mockResolvedValue(catalog.worlds);
    catalog.fetchScopes.mockImplementation(async (worldId: string) =>
      [1, 2, 3, 4].map((index) => ({
        id: `${worldId}-scope-${index}`,
        name: `نطاق ${index}`,
        sortOrder: index,
        usableSlots: ["slot_1"],
      })),
    );
  });

  it("offers join-by-code and how-to-play, and no random pick in the Worlds section", async () => {
    render(
      <QueryClientProvider client={makeClient()}>
        <JoinByCodeLink />
        <WorldsHome />
      </QueryClientProvider>,
    );

    expect(screen.getByRole("link", { name: /كيف تلعب/ })).toHaveAttribute(
      "href",
      "/how-to-play",
    );

    // The site header is outside this page; its button asks for the box.
    await userEvent.click(screen.getByRole("link", { name: "ادخل بكود" }));
    await userEvent.type(screen.getByTestId("hero-join-code-input"), "yq6wbtn");
    await userEvent.click(screen.getByTestId("hero-join-code-submit"));
    expect(nav.push).toHaveBeenCalledWith("/join/live-session/YQ6WBTN");

    await screen.findByRole("button", { name: "كرة القدم" });
    expect(screen.queryByTestId("worlds-home-random-pick")).toBeNull();
  });

  it("ends the Match on the screen with one way on and no share clutter (batch 7)", () => {
    const client = makeClient();
    const wrap = (
      actor: "participant" | "controller" | "shared-screen",
      snapshot = completedMatchSnapshot(),
    ) =>
      render(
        <QueryClientProvider client={client}>
          <LiveSessionContext.Provider
            value={
              {
                snapshot,
                connection: "connected",
                command: vi.fn(),
              } as unknown as React.ContextType<typeof LiveSessionContext>
            }
          >
            <UnifiedMatchComplete actor={actor} />
          </LiveSessionContext.Provider>
        </QueryClientProvider>,
      );

    // No titles (an old Match): the result carries «مباراة جديدة» itself.
    const controllerView = wrap("controller");
    expect(screen.getByTestId("match-end-title")).toHaveTextContent(
      "المباراة للأزرق!",
    );
    expect(document.body.textContent).not.toContain("أبطال الأكوان");
    expect(screen.getByTestId("match-complete-new-match")).toHaveAttribute(
      "href",
      "/#worlds",
    );
    expect(screen.queryByTestId("match-complete-whatsapp")).toBeNull();
    expect(screen.queryByTestId("match-complete-save-card")).toBeNull();
    controllerView.unmount();

    // The shared screen shows the result and nothing to press.
    const sharedView = wrap("shared-screen");
    expect(screen.queryByTestId("match-complete-new-match")).toBeNull();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    sharedView.unmount();

    // With titles, the room moves on to them, the MVP last.
    const titled = completedMatchSnapshot();
    (titled.match as unknown as { titles: unknown }).titles = {
      awarded: [
        {
          key: "bomb-fridge",
          modeKey: "bomb",
          titleAr: "الثلاجة",
          holder: { kind: "team", teamId: "team-b", name: "الأحمر" },
          statAr: "9 أجوبة والقنبلة عندهم",
          value: 9,
        },
      ],
      mvp: {
        holder: {
          kind: "player",
          participantId: "p-1",
          name: "سارة",
          avatarKey: "star",
          teamId: "team-a",
        },
        correct: 14,
        statAr: "14 جواب صح في المباراة",
      },
    };
    wrap("controller", titled);
    expect(screen.getByTestId("match-end-titles")).toBeInTheDocument();
    expect(screen.getByTestId("match-title-bomb-fridge")).toHaveTextContent(
      "الثلاجة",
    );
    expect(screen.getByTestId("match-title-mvp")).toHaveTextContent("سارة");
    expect(screen.getByTestId("match-complete-new-match")).toBeInTheDocument();
    expect(screen.getByTestId("match-complete-home")).toHaveAttribute("href", "/");
  });

  it("renders the 16:9 how-to-play explainer stage", async () => {
    render(
      <HowToPlayHero />,
    );

    expect(screen.getByTestId("how-to-play-stage")).toBeInTheDocument();
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue(undefined);
    await userEvent.click(screen.getByTestId("how-to-play-stage-play"));
    expect(play).toHaveBeenCalled();
    play.mockRestore();
    const video = screen.getByTestId("how-to-play-video");
    expect(video).toBeInTheDocument();
    expect(video).toHaveAttribute("src", "/video/how-to-play-v2.mp4");
  });
});
