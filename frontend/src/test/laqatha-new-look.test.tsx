import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  gameplayCommand: vi.fn(),
  connection: "connected",
  nowMs: Date.parse("2026-01-01T00:00:10Z"),
}));

vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  () => ({ useLiveSessionClock: () => mocks.nowMs }),
);
vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    snapshot: {
      teams: [
        { id: "team-a", name: "ألفا" },
        { id: "team-b", name: "بيتا" },
      ],
      participants: [
        {
          id: "p-a1",
          displayName: "محمد",
          teamId: "team-a",
          avatarKey: "astronaut",
        },
        {
          id: "p-a2",
          displayName: "سارة",
          teamId: "team-a",
          avatarKey: "star",
        },
        {
          id: "p-b1",
          displayName: "خالد",
          teamId: "team-b",
          avatarKey: "rocket",
        },
      ],
      serverTimestamp: "2026-01-01T00:00:10Z",
    },
    snapshotReceivedAtMs: mocks.nowMs,
    gameplayCommand: mocks.gameplayCommand,
    connection: mocks.connection,
  }),
}));

import { LaqathaGameplayPanel } from "@/features/live-game-session/components/laqatha-gameplay-panel";

const textClue = (order: number) => ({
  order,
  value: 6 - order,
  modality: "text" as const,
  text: { ar: `دليل ${order}` },
});

const state = (overrides: Record<string, unknown> = {}) => ({
  phase: "revealing",
  currentQuestionIndex: 0,
  questionCount: 3,
  revealedClueCount: 2,
  currentReward: 4,
  cluesJson: JSON.stringify([textClue(1), textClue(2)]),
  claimOwnerTeamId: null,
  failedTeamIdsJson: "[]",
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  deadlineAt: "2026-01-01T00:00:13Z",
  ...overrides,
});

const runtime = (modeState: Record<string, unknown>, actions: string[] = []) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    status: "round-active",
    revision: 1,
    mode: { key: "laqatha", version: 1, stateSchemaVersion: 1 },
    modeState,
    activeRound: { id: "round-1", status: "active" },
    availableActions: actions,
    completedRounds: [],
    transitions: [],
    serverTimestamp: "2026-01-01T00:00:10Z",
  }) as never;

beforeEach(() => mocks.gameplayCommand.mockReset());

/**
 * «القطها» in the new look: a little cinema. Its curtain never hides a clue or
 * a name the server has not shown yet: what is not out is not in the page.
 */
const show = (
  modeState: Record<string, unknown>,
  actor: "shared-screen" | "participant" = "shared-screen",
  actions: string[] = [],
) =>
  render(
    <LaqathaGameplayPanel
      runtime={runtime(modeState, actions)}
      actor={actor}
    />,
  );

const claiming = {
  phase: "claiming",
  claimOwnerTeamId: "team-a",
  claimOwnerParticipantId: "p-a2",
  cluesJson: "[]",
  deadlineAt: "2026-01-01T00:00:27Z",
};

describe("only what is already out is in the page", () => {
  it("draws the opened clues on an open cinema, and a bare dot for the rest", () => {
    show(state());
    expect(screen.getByTestId("laqatha-cinema")).toHaveAttribute(
      "data-curtain",
      "open",
    );
    expect(screen.getAllByTestId(/^laqatha-clue-\d$/)).toHaveLength(2);
    for (const order of [3, 4, 5])
      expect(screen.queryByTestId(`laqatha-clue-${order}`)).toBeNull();
    expect(screen.queryByTestId("laqatha-reveal")).toBeNull();
  });

  it("slides one curtain shut and open again, never a new one", () => {
    const at = (modeState: Record<string, unknown>) => (
      <LaqathaGameplayPanel
        runtime={runtime(modeState)}
        actor="shared-screen"
      />
    );
    const { rerender } = render(at(state()));
    const cinema = screen.getByTestId("laqatha-cinema");
    rerender(at(state(claiming)));
    expect(screen.getByTestId("laqatha-cinema")).toBe(cinema);
    expect(cinema).toHaveAttribute("data-curtain", "closed");
    rerender(at(state({ failedTeamIdsJson: JSON.stringify(["team-a"]) })));
    expect(screen.getByTestId("laqatha-cinema")).toBe(cinema);
    expect(cinema).toHaveAttribute("data-curtain", "open");
  });

  it("closes the curtain on a grab, with no clue left behind it", () => {
    show(state(claiming));
    expect(screen.getByTestId("laqatha-cinema")).toHaveAttribute(
      "data-curtain",
      "closed",
    );
    expect(screen.getByTestId("laqatha-grabbed")).toHaveTextContent("سارة");
    expect(document.body.textContent).not.toMatch(/دليل \d/);
  });

  it("gives a phone the price and the button, never a clue", () => {
    show(state({ canClaim: true }), "participant", ["mode:claim-laqatha"]);
    expect(screen.getByTestId("laqatha-phone-reward")).toHaveTextContent("4");
    expect(document.body.textContent).not.toMatch(/دليل \d/);
  });
});

describe("a reload in the middle lands on the current step", () => {
  it("stands on the newest clue with its own price", () => {
    show(
      state({
        revealedClueCount: 4,
        currentReward: 2,
        cluesJson: JSON.stringify([1, 2, 3, 4].map(textClue)),
      }),
    );
    const newest = screen.getByTestId("laqatha-clue-4");
    expect(newest).toHaveAttribute("data-current", "true");
    expect(newest).toHaveTextContent("2");
    expect(screen.getByTestId("laqatha-clue-1")).not.toHaveAttribute(
      "data-current",
    );
  });

  it("stands behind the closed curtain in the middle of a grab", () => {
    show(state({ ...claiming, currentReward: 3 }));
    expect(screen.getByTestId("laqatha-cinema")).toHaveAttribute(
      "data-curtain",
      "closed",
    );
    expect(screen.getByTestId("laqatha-reward")).toHaveTextContent("3");
    expect(screen.queryByTestId("laqatha-clues")).toBeNull();
  });
});
