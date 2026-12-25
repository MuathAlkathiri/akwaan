import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MovingXoPhonePanel } from "@/features/live-game-session/components/moving-xo-phone-panel";
import { MovingXoScreen } from "@/features/live-game-session/components/moving-xo-screen";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";

/**
 * «إكس أو» in the new look: the marks are alive, so the oldest one is seen
 * packing before it goes and going when a fourth is placed. A screen that
 * loads in the middle stands where the board stands, and replays nothing.
 */

const NOW = Date.parse("2026-01-01T00:00:10.000Z");
const ago = (ms: number) => new Date(NOW - ms).toISOString();
const A = "team-alpha";
const B = "team-beta";

/** ألفا holds 0, 4 and 7; its oldest is 0. */
const THREE = {
  cells: [A, B, null, null, A, B, B, A, null],
  markOrder: { [A]: [0, 4, 7], [B]: [1, 5, 6] },
};
/** The same board after the fourth: 0 has left for 8. */
const FOURTH = {
  cells: [null, B, null, null, A, B, B, A, A],
  markOrder: { [A]: [4, 7, 8], [B]: [1, 5, 6] },
};
const question = {
  contentItemId: "item-1",
  scopeId: "scope",
  answerMode: "match",
  prompt: { ar: "وش أنا؟" },
  media: { type: "none", assets: [] },
  options: [],
};
const placing = (over: Record<string, unknown> = {}) => ({
  phase: "placement",
  activeTeamId: A,
  board: THREE,
  successfulMoveCount: 6,
  decisivePhase: false,
  questionsPresented: 7,
  legalCells: [0, 2, 3, 8],
  expiringCell: 0,
  deadlineAt: ago(-7_000),
  ...over,
});
const moved = (elapsedMs: number, over: Record<string, unknown> = {}) => ({
  phase: "answering",
  activeTeamId: B,
  board: FOURTH,
  successfulMoveCount: 7,
  decisivePhase: false,
  questionsPresented: 8,
  deadlineAt: ago(-62_000),
  question,
  lastMoveJson: JSON.stringify({
    teamId: A,
    cell: 8,
    fromCell: 0,
    decisiveStarted: false,
    resolvedAt: ago(elapsedMs),
  }),
  ...over,
});

const tree = (
  modeState: Record<string, unknown>,
  surface: "tv" | "phone" = "tv",
) => {
  const Screen = surface === "tv" ? MovingXoScreen : MovingXoPhonePanel;
  return (
    <LiveSessionContext.Provider
      value={
        {
          snapshot: {
            sessionId: "s",
            revision: 1,
            serverTimestamp: new Date(NOW).toISOString(),
            teams: [
              { id: A, name: "ألفا", active: true },
              { id: B, name: "بيتا", active: true },
            ],
            participants: [],
            availableActions: [],
          },
          snapshotReceivedAtMs: NOW,
          connection: "connected",
          gameplayCommand: vi.fn(),
          resync: vi.fn(),
        } as never
      }
    >
      <LiveSessionClockContext.Provider value={NOW}>
        <Screen
          runtime={
            {
              runtimeId: "r",
              sessionId: "s",
              mode: { key: "moving-xo", version: 1 },
              status: "round-active",
              revision: 1,
              availableActions: [],
              activeRound: { id: "round", sequence: 1, status: "active" },
              modeState,
            } as never
          }
        />
      </LiveSessionClockContext.Provider>
    </LiveSessionContext.Provider>
  );
};

const packed = () => [
  ...document.querySelectorAll<SVGElement>(
    '[data-testid="moving-xo-board"] [data-packed="true"]',
  ),
];

describe("the oldest mark is shown leaving when a fourth is placed", () => {
  it("packs its case while the team still chooses, and only that one", () => {
    render(tree(placing()));
    expect(packed().map((mark) => mark.dataset.cell)).toEqual(["0"]);
    expect(
      within(screen.getByTestId("moving-xo-board")).getByText("بتنتقل"),
    ).toBeInTheDocument();
  });

  it("flies off with its case from the cell it left, which stays marked", () => {
    const view = render(tree(placing()));
    view.rerender(tree(moved(200)));
    const landing = document.querySelector<SVGElement>("[data-move='landing']")!;
    expect(landing.dataset.flying).toBe("true");
    expect(landing.querySelector("[data-packed='true']")).not.toBeNull();
    expect(document.querySelector("[data-move='flight']")).not.toBeNull();
    expect(screen.getByTestId("moving-xo-cell-0")).toHaveAttribute(
      "data-owner",
      "empty",
    );
    expect(document.querySelector("[data-left='0']")).not.toBeNull();
  });

  it("packs nothing before a team has its three, nor once الحسم is on", () => {
    const view = render(
      tree(
        placing({
          expiringCell: undefined,
          legalCells: [2, 3, 5, 6, 7, 8],
          board: {
            cells: [A, B, null, null, A, null, null, null, null],
            markOrder: { [A]: [0, 4], [B]: [1] },
          },
        }),
      ),
    );
    expect(packed()).toEqual([]);
    view.rerender(
      tree(placing({ decisivePhase: true, expiringCell: undefined, legalCells: [2, 3, 8] })),
    );
    expect(packed()).toEqual([]);
    // Every mark on the board is held where it stands.
    expect(document.querySelectorAll("[data-locked='true']")).toHaveLength(6);
  });
});

describe("a reload in the middle lands on the current step", () => {
  it("finds the moved mark in its new cell, and flies nothing again", () => {
    render(tree(moved(1_000)));
    expect(screen.getByTestId("moving-xo-screen")).toHaveAttribute(
      "data-moment",
      "move",
    );
    expect(
      document.querySelector<SVGElement>("[data-move='landing']")!.dataset
        .flying,
    ).toBe("false");
    expect(screen.getByTestId("moving-xo-cell-8")).toHaveAttribute(
      "data-owner",
      A,
    );
  });

  it("opens on the choice with the clock running", () => {
    render(tree(placing()));
    expect(screen.getByTestId("moving-xo-screen")).toHaveAttribute(
      "data-moment",
      "place",
    );
    expect(screen.getByTestId("moving-xo-timer")).toHaveTextContent("7");
  });

  it("keeps a waiting phone on the board as it stands", () => {
    render(tree(moved(5_000, { activeTeamId: A }), "phone"));
    expect(screen.getByTestId("moving-xo-cell-0")).toHaveAttribute(
      "data-owner",
      "empty",
    );
    expect(document.querySelector("[data-move]")).toBeNull();
  });
});

describe("the page it stands on", () => {
  it.each([
    ["the choice", placing()],
    ["the move", moved(200)],
    ["the wait between turns", placing({ phase: "question-pending" })],
  ])("is the charcoal one: %s", (_name, state) => {
    render(tree(state));
    expect(screen.getByTestId("moving-xo-screen")).toHaveAttribute(
      "data-look-stage",
    );
  });
});

describe("الحسم", () => {
  const corners = () => [
    ...document.querySelectorAll<SVGElement>("[data-locked='true']"),
  ];
  it("closes the corners as it starts, and finds them closed after a reload", () => {
    const view = render(tree(moved(20_000)));
    expect(corners()).toHaveLength(0);
    view.rerender(tree(moved(20_000, { decisivePhase: true })));
    expect(corners()).toHaveLength(6);
    expect(corners().every((path) => path.dataset.still === "false")).toBe(true);
    view.unmount();

    render(tree(moved(20_000, { decisivePhase: true })));
    expect(corners()).toHaveLength(6);
    expect(corners().every((path) => path.dataset.still === "true")).toBe(true);
  });
});
