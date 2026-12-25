import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MatchScoreHud } from "@/features/live-game-session/match/components/match-score-hud";
import { UnifiedBoard } from "@/features/live-game-session/match/components/unified-board";
import { LAPTOP_BOARD_QUERY } from "@/features/live-game-session/match/components/use-laptop-board";
import type {
  MatchSlotKey,
  UnifiedBoardPosition,
} from "@/features/live-game-session/match/types";

/** The laptop board: Scopes folded under each World, and its own tile states. */

vi.mock("@/features/match-setup", () => ({
  prepareUnifiedChallenge: vi.fn(),
  occurrenceLabel: (index: number) => `العالم ${index + 1}`,
}));
vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  usePlayableWorlds: () => ({ data: [] }),
}));

const SLOTS: MatchSlotKey[] = ["slot_1", "slot_2", "slot_3", "slot_4"];
const won = (a: number, b: number): Partial<UnifiedBoardPosition> => ({
  status: "completed",
  scoreSummary: [
    { teamId: "team-a", signedTotal: a, displayTotal: a },
    { teamId: "team-b", signedTotal: b, displayTotal: b },
  ],
});

function board(
  overrides: Record<string, Partial<UnifiedBoardPosition>> = {},
  matchId = "match-1",
) {
  const positions = [0, 1, 2].flatMap((occurrenceIndex) =>
    SLOTS.map((slotKey) => {
      const positionKey = `${occurrenceIndex}#${slotKey}`;
      return {
        positionKey,
        occurrenceIndex,
        worldId: `world-${occurrenceIndex}`,
        slotKey,
        challengeKey: "bomb",
        challengeName: "القنبلة",
        launchability: "launchable",
        status: "available",
        ...overrides[positionKey],
      } as UnifiedBoardPosition;
    }),
  );
  const teams = [
    { teamId: "team-a", name: "ألفا", signedTotal: 0, displayTotal: 0 },
    { teamId: "team-b", name: "بيتا", signedTotal: 0, displayTotal: 0 },
  ];
  const snapshot = {
    sessionId: "session-1",
    teams: [],
    match: {
      id: matchId,
      revision: 1,
      availableActions: ["match:launch-challenge"],
      standings: teams,
      scoring: { matchTotals: teams },
      unified: {
        selectingTeamId: "team-a",
        occurrences: [0, 1, 2].map((occurrenceIndex) => ({
          occurrenceIndex,
          worldId: `world-${occurrenceIndex}`,
          worldName: `عالم ${occurrenceIndex}`,
          selectedScopes: SLOTS.map((slot) => ({
            scopeId: `${occurrenceIndex}-${slot}`,
            name: `نطاق ${occurrenceIndex} ${slot}`,
          })),
        })),
        board: {
          positions,
          totalPositionCount: 12,
          completedPositionCount: positions.filter(
            (position) => position.status === "completed",
          ).length,
        },
      },
    },
  };
  return (
    <QueryClientProvider client={new QueryClient()}>
      <LiveSessionContext.Provider value={{ snapshot } as never}>
        <UnifiedBoard actor="controller" />
      </LiveSessionContext.Provider>
    </QueryClientProvider>
  );
}

const header = (index: number) =>
  within(screen.getByTestId(`world-scopes-card-${index}`)).getByRole("button");
const expanded = () =>
  [0, 1, 2].map((index) => header(index).getAttribute("aria-expanded"));
const tile = (key: string) => screen.getByTestId(`unified-position-${key}`);
const disc = (key: string) =>
  within(tile(key)).getByTestId("position-disc").className;

beforeEach(() => {
  window.sessionStorage.clear();
  vi.stubGlobal("matchMedia", (media: string) => ({
    media,
    matches: media === LAPTOP_BOARD_QUERY,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the Scopes card", () => {
  it("opens all at first, closes all once after the first challenge, then each is its own", () => {
    const view = render(board());
    expect(expanded()).toEqual(["true", "true", "true"]);
    expect(header(0)).toHaveTextContent("4 نطاقات");

    view.rerender(board({ "0#slot_1": won(1, 0) }));
    expect(expanded()).toEqual(["false", "false", "false"]);

    fireEvent.click(header(1));
    expect(expanded()).toEqual(["false", "true", "false"]);

    // A second finished challenge does not close them again.
    view.rerender(board({ "0#slot_1": won(1, 0), "0#slot_2": won(0, 1) }));
    expect(expanded()).toEqual(["false", "true", "false"]);
  });

  it("still closes a card the host had toggled during the first turn", () => {
    const view = render(board());
    fireEvent.click(header(2));
    fireEvent.click(header(2));
    expect(expanded()).toEqual(["true", "true", "true"]);
    view.rerender(board({ "0#slot_1": won(1, 0) }));
    expect(expanded()).toEqual(["false", "false", "false"]);
  });

  it("keeps its state while the board is away, and starts fresh in another Match", () => {
    const played = { "0#slot_1": won(1, 0) };
    const first = render(board(played));
    fireEvent.click(header(0));
    first.unmount();
    const second = render(board(played));
    expect(expanded()).toEqual(["true", "false", "false"]);
    second.rerender(board({}, "match-2"));
    expect(expanded()).toEqual(["true", "true", "true"]);
    second.rerender(board(played, "match-2"));
    expect(expanded()).toEqual(["false", "false", "false"]);
  });

  it("hides a closed list without taking its height away", () => {
    render(board({ "0#slot_1": won(1, 0) }));
    const list = screen.getByTestId("world-scopes-0");
    expect(list).toHaveClass("invisible");
    expect(header(0)).toHaveAttribute("aria-controls", list.id);
    fireEvent.click(header(0));
    expect(list).not.toHaveClass("invisible");
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
  });
});

describe("the laptop tiles", () => {
  it("fills a finished one with the winner's colour, and a draw with both", () => {
    render(board({ "0#slot_1": won(0, 2), "0#slot_2": won(1, 1) }));
    expect(disc("0#slot_1")).toContain("bg-team-2-base");
    expect(disc("0#slot_1")).not.toContain("shadow");
    expect(tile("0#slot_1").getAttribute("aria-label")).toContain("بيتا");
    expect(disc("0#slot_2")).toContain("--team-1-base");
    expect(disc("0#slot_2")).toContain("--team-2-base");
    expect(disc("0#slot_2")).not.toMatch(/bg-team-/);
    expect(tile("0#slot_2").getAttribute("aria-label")).toContain("تعادل");
  });

  it("locks what cannot be played, with the word only in its label", () => {
    render(
      board({
        "0#slot_1": {
          status: "unavailable",
          unavailableReason: "content_short",
        },
        "0#slot_2": { contentSpent: true },
      }),
    );
    const short = tile("0#slot_1");
    expect(within(short).getByTestId("position-lock")).toBeTruthy();
    expect(short.textContent).toBe("القنبلة");
    expect(short.getAttribute("aria-label")).toContain("غير متاح");
    const spent = tile("0#slot_2");
    expect(within(spent).getByTestId("position-lock")).toBeTruthy();
    expect(spent.textContent).toBe("القنبلة");
    expect(spent.getAttribute("aria-label")).toContain("خلّصتوها");
    expect(spent.tagName).toBe("ARTICLE");
  });

  it("has no dash tally in this range", () => {
    render(board());
    expect(screen.queryByTestId("world-tally-0")).toBeNull();
  });
});

describe("the score buttons", () => {
  it("wait behind the score, one team at a time", () => {
    const onScore = vi.fn();
    render(
      <MatchScoreHud
        teams={[
          { id: "team-a", name: "ألفا", score: 2 },
          { id: "team-b", name: "بيتا", score: 1 },
        ]}
        canScore
        canArmDouble={false}
        onScore={onScore}
        onArmDouble={() => undefined}
      />,
    );
    expect(screen.queryByRole("button", { name: /نقطة/ })).toBeNull();
    const alpha = screen.getByRole("button", { name: /ألفا/ });
    expect(alpha).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(alpha);
    expect(alpha).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("button", { name: "إضافة نقطة إلى ألفا" }));
    fireEvent.click(screen.getByRole("button", { name: "إنقاص نقطة من ألفا" }));
    expect(onScore.mock.calls).toEqual([
      ["team-a", 1],
      ["team-a", -1],
    ]);

    fireEvent.click(screen.getByRole("button", { name: /^بيتا/ }));
    expect(screen.getAllByRole("button", { name: /نقطة/ })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /نقطة.*ألفا/ })).toBeNull();
  });
});
