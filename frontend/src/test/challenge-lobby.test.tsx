import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChallengeLobby } from "@/features/live-game-session/match/components/challenge-lobby";
import { UnifiedPreflightStage } from "@/features/live-game-session/match/components/unified-preflight-stage";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { CHALLENGE_CARD_CAPTIONS } from "@/features/live-game-session/match/challenge-card.presentation";
import { CHALLENGE_MOTION } from "@/features/live-game-session/match/components/challenge-card-motion";
import {
  LOBBY_CHALLENGE_KEYS,
  PAUSED_CHALLENGE_KEYS,
  usesChallengeLobby,
} from "@/features/live-game-session/match/lobby-challenges";
import type { UnifiedPreflight } from "@/features/live-game-session/match/types";

// The host fetches the catalog for the World's planet; there is no server here.
vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  usePlayableWorlds: () => ({ data: [] }),
}));

/**
 * The challenge lobby: the host's pre-challenge screen for every challenge told
 * in pictures. It has two states — a player is missing, everyone is ready — and
 * the paused challenges, and every screen under 1024px, keep the old one.
 */

function team(
  teamId: string,
  teamName: string,
  connectedCount: number,
  ready: boolean,
) {
  return {
    teamId,
    teamName,
    connectedCount,
    minimum: 1,
    ready,
    participants: [],
  };
}

function preflightOf(
  overrides: Partial<UnifiedPreflight> = {},
): UnifiedPreflight {
  return {
    positionKey: "0#slot_1",
    occurrenceIndex: 0,
    slotKey: "slot_1",
    worldId: "world-games",
    worldName: "ألعاب الفيديو",
    challengeTypeId: "t",
    challengeKey: "read-your-opponent",
    challengeName: "اقرأ خصمك",
    requiresPhones: true,
    selectedScopes: [],
    join: { joinCode: "KX42QZ", joinPath: "/join/live-session/KX42QZ" },
    teams: [
      team("team-a", "أسود الشمال", 2, true),
      team("team-b", "صقور الرياض", 0, false),
    ],
    allTeamsReady: false,
    readyToLaunch: false,
    blockingReasons: [],
    preparedAt: "2026-12-17T00:00:00.000Z",
    ...overrides,
  } as UnifiedPreflight;
}

function renderLobby(
  preflight: UnifiedPreflight,
  props: Partial<Parameters<typeof ChallengeLobby>[0]> = {},
) {
  const onLaunch = vi.fn();
  render(
    <ChallengeLobby
      preflight={preflight}
      sessionId="s"
      launching={false}
      cancelling={false}
      onCancel={() => {}}
      onLaunch={onLaunch}
      {...props}
    />,
  );
  return { onLaunch };
}

describe("the challenge lobby while a player is missing", () => {
  it("asks the room to scan, and names the one team it waits for", () => {
    renderLobby(preflightOf());

    const lobby = screen.getByTestId("challenge-lobby");
    expect(lobby).toHaveAttribute("data-state", "wait");
    const title = screen.getByRole("heading", {
      level: 2,
      name: /ناقصنا لاعب/,
    });
    expect(title).toHaveTextContent("ناقصنا لاعب، امسح وادخل");
    // No glow around the ticket: only its purple shadow, in both states.
    expect(screen.getByTestId("challenge-lobby-ticket").className).not.toMatch(
      /lobby-glow/,
    );
    const waiting = screen.getByTestId("challenge-lobby-waiting");
    expect(waiting).toBeDisabled();
    expect(waiting).toHaveTextContent("بانتظار لاعب من صقور الرياض");
    // The start button is laid out, hidden, so nothing moves when it shows.
    const start = screen.getByTestId("preflight-start");
    expect(start).toBeDisabled();
    expect(start).toHaveClass("invisible");
    expect(start).toHaveAttribute("aria-hidden", "true");
  });

  it("waits for both teams when both are short", () => {
    renderLobby(
      preflightOf({
        teams: [
          team("team-a", "أسود الشمال", 0, false),
          team("team-b", "صقور الرياض", 0, false),
        ],
      }),
    );

    expect(screen.getByTestId("challenge-lobby-waiting")).toHaveTextContent(
      "بانتظار الفريقين",
    );
  });

  it("shows a «؟» for the short team and each team's connected phones", () => {
    renderLobby(preflightOf());

    const short = screen.getByTestId("challenge-lobby-team-team-b");
    expect(short).toHaveAttribute("data-ready", "false");
    expect(short).toHaveTextContent("؟");
    expect(
      screen.getByRole("img", { name: "عدد المتصلين في أسود الشمال: 2" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "عدد المتصلين في صقور الرياض: 0" }),
    ).toBeInTheDocument();
  });

  it("carries the real join QR and code", () => {
    renderLobby(preflightOf());

    expect(
      screen.getByRole("button", { name: /باركود الانضمام/ }),
    ).toBeInTheDocument();
    const code = screen.getByTestId("challenge-lobby-join-code");
    expect(code).toHaveTextContent("KX42QZ");
    // The numbers' face has no letters: a code in it is drawn in two faces.
    expect(code.className).toContain("font-question");
    expect(code.className).not.toContain("look-number-font");
  });

  it("tells the challenge's three pictures by its own captions", () => {
    renderLobby(preflightOf());

    const cards = screen.getAllByTestId("challenge-lobby-card");
    expect(cards).toHaveLength(3);
    expect(cards[0]).toHaveTextContent("هم يجاوبون، وأنتم تقرونهم");
    for (const card of cards) {
      expect(card.tagName).toBe("LI");
      expect(within(card).queryByRole("button")).toBeNull();
    }
  });

  it("opens the team's players panel from its place on the ticket", () => {
    renderLobby(preflightOf());

    fireEvent.click(screen.getByRole("button", { name: "تفاصيل صقور الرياض" }));
    expect(screen.getByTestId("preflight-team-panel")).toHaveAccessibleName(
      "لاعبو صقور الرياض",
    );
  });
});

describe("the challenge lobby when everyone is ready", () => {
  it("says so, stops the glow and starts the challenge", () => {
    const { onLaunch } = renderLobby(
      preflightOf({
        teams: [
          team("team-a", "أسود الشمال", 2, true),
          team("team-b", "صقور الرياض", 1, true),
        ],
        allTeamsReady: true,
        readyToLaunch: true,
      }),
    );

    expect(screen.getByTestId("challenge-lobby")).toHaveAttribute(
      "data-state",
      "ready",
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "الكل جاهز" }),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("challenge-lobby-ticket").className,
    ).not.toContain("animate-lobby-glow");
    expect(screen.getByTestId("challenge-lobby-waiting")).toHaveClass(
      "invisible",
    );
    const start = screen.getByTestId("preflight-start");
    expect(start).toBeEnabled();
    expect(start).toHaveTextContent("ابدأ التحدي");
    fireEvent.click(start);
    expect(onLaunch).toHaveBeenCalledTimes(1);
  });

  it("keeps the launching text and the error", () => {
    renderLobby(preflightOf({ readyToLaunch: true }), {
      launching: true,
      error: "انقطع لاعب",
    });

    expect(screen.getByTestId("preflight-start")).toHaveTextContent(
      "نبدأ الحين…",
    );
    expect(screen.getByTestId("preflight-start")).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("انقطع لاعب");
  });
});

describe("which preflight the host gets", () => {
  let wide = true;
  beforeEach(() => {
    wide = true;
    vi.stubGlobal(
      "matchMedia",
      (query: string) =>
        ({
          matches: query.includes("min-width") ? wide : true,
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function renderStage(challengeKey: string) {
    const preflight = preflightOf({ challengeKey });
    const snapshot = {
      sessionId: "s",
      revision: 1,
      teams: [],
      participants: [],
      match: {
        revision: 1,
        stage: { key: "preflight" },
        unified: { preflight },
      },
    };
    render(
      <LiveSessionContext.Provider value={{ snapshot } as never}>
        <UnifiedPreflightStage actor="controller" />
      </LiveSessionContext.Provider>,
    );
  }

  it("lists every pictured challenge, and only those", () => {
    expect([...LOBBY_CHALLENGE_KEYS].sort()).toEqual(
      Object.keys(CHALLENGE_MOTION).sort(),
    );
    for (const key of LOBBY_CHALLENGE_KEYS) {
      expect(CHALLENGE_CARD_CAPTIONS[key], key).toBeDefined();
    }
  });

  it("never moves a paused challenge to the lobby", () => {
    expect(PAUSED_CHALLENGE_KEYS).toEqual(["rakkibha", "one-clue"]);
    for (const key of PAUSED_CHALLENGE_KEYS) {
      expect(LOBBY_CHALLENGE_KEYS, key).not.toContain(key);
      expect(usesChallengeLobby(key), key).toBe(false);
    }
  });

  it("gives «القطها» the lobby too", () => {
    renderStage("laqatha");
    expect(screen.getByTestId("challenge-lobby")).toBeInTheDocument();
    expect(screen.queryByTestId("challenge-preflight")).toBeNull();
  });

  it("gives «اقرأ خصمك» the lobby on a wide screen", () => {
    renderStage("read-your-opponent");
    expect(screen.getByTestId("challenge-lobby")).toBeInTheDocument();
    expect(screen.queryByTestId("challenge-preflight")).toBeNull();
  });

  it("keeps the old screen for a challenge not in the list", () => {
    renderStage("rakkibha");
    expect(screen.getByTestId("challenge-preflight")).toBeInTheDocument();
    expect(screen.queryByTestId("challenge-lobby")).toBeNull();
  });

  it("keeps the old screen under 1024px", () => {
    wide = false;
    renderStage("read-your-opponent");
    expect(screen.getByTestId("challenge-preflight")).toBeInTheDocument();
    expect(screen.queryByTestId("challenge-lobby")).toBeNull();
  });
});
