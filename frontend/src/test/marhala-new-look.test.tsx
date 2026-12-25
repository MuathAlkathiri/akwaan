import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MarhalaScreen } from "@/features/live-game-session/components/marhala-screen";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import {
  MARHALA_DICE_MS,
  MARHALA_STEP_MS,
} from "@/features/live-game-session/match/marhala.presentation";

/**
 * «المرحلة» in the new look: the building is only a drawing. A piece climbs
 * exactly what the die showed, the die shows exactly what the server rolled,
 * and a screen that loads in the middle stands where the race stands.
 */

const NOW = Date.parse("2026-01-01T00:00:10.000Z");

const race = (over: Record<string, unknown> = {}) => ({
  phase: "difficulty-choice",
  activeTeamId: "team-beta",
  teamIdsJson: JSON.stringify(["team-alpha", "team-beta"]),
  positionsJson: JSON.stringify({ "team-alpha": 9, "team-beta": 1 }),
  turnNumber: 4,
  availableDifficultiesJson: JSON.stringify(["easy", "medium", "hard"]),
  movementRangesJson: JSON.stringify({
    easy: { min: 1, max: 2 },
    medium: { min: 2, max: 4 },
    hard: { min: 4, max: 6 },
  }),
  ...over,
});

/** ألفا stood on 5 and rolled a 4. */
const rolled = (elapsedMs: number) =>
  race({
    lastTurnJson: JSON.stringify({
      turnNumber: 3,
      teamId: "team-alpha",
      difficulty: "medium",
      correct: true,
      resolvedBy: "answer",
      correctAnswer: "Las Plagas",
      movement: 4,
      fromPosition: 5,
      baseLanding: 9,
      finalLanding: 9,
      tile: "normal",
      resolvedAt: new Date(NOW - elapsedMs).toISOString(),
    }),
  });

const tree = (modeState: Record<string, unknown>) => (
  <LiveSessionContext.Provider
    value={
      {
        snapshot: {
          sessionId: "s",
          revision: 1,
          serverTimestamp: new Date(NOW).toISOString(),
          teams: [
            { id: "team-alpha", name: "ألفا", active: true },
            { id: "team-beta", name: "بيتا", active: true },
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
      <MarhalaScreen
        runtime={
          {
            runtimeId: "r",
            sessionId: "s",
            mode: { key: "marhala", version: 1 },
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

const stands = () =>
  Number(
    screen
      .getByTestId("marhala-token-team-alpha")
      .getAttribute("data-position"),
  );

beforeEach(() => {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as never;
});

describe("the piece moves exactly the die's number", () => {
  it("shows the rolled number over the board while the piece still stands", () => {
    render(tree(rolled(MARHALA_DICE_MS / 2)));
    expect(
      within(screen.getByTestId("marhala-tv-die")).getByTestId("die-face"),
    ).toHaveAttribute("data-value", "4");
    expect(stands()).toBe(5);
  });

  it("hops one station at a time, four times and no more", () => {
    const seen = [0, 1, 2, 3, 4].map((hop) => {
      const { unmount } = render(
        tree(rolled(MARHALA_DICE_MS + hop * MARHALA_STEP_MS + 10)),
      );
      expect(screen.queryByTestId("marhala-tv-die")).toBeNull();
      const at = stands();
      unmount();
      return at;
    });
    expect(seen).toEqual([6, 7, 8, 9, 9]);
  });
});

describe("a reload in the middle lands on the current step", () => {
  it("stands in the middle of a climb", () => {
    render(tree(rolled(MARHALA_DICE_MS + 2 * MARHALA_STEP_MS + 10)));
    expect(screen.getByTestId("marhala-tv-move")).toBeInTheDocument();
    expect(stands()).toBe(8);
  });

  it("opens on a question with its stations lit, and no answer marked", () => {
    render(
      tree(
        race({
          phase: "question",
          activeTeamId: "team-alpha",
          selectedDifficulty: "medium",
          possibleLandingsJson: JSON.stringify([11, 12, 13]),
          questionPrompt: JSON.stringify({ ar: "وش اسم حصان Geralt؟" }),
          questionOptionsJson: JSON.stringify([
            { id: "a", label: { ar: "Roach" } },
            { id: "b", label: { ar: "Epona" } },
          ]),
        }),
      ),
    );
    expect(screen.getByTestId("marhala-tv-question")).toBeInTheDocument();
    for (const station of [11, 12, 13])
      expect(
        screen.getByTestId(`marhala-candidate-${station}`),
      ).toBeInTheDocument();
    expect(document.querySelector('[data-state="right"]')).toBeNull();
  });
});

describe("the level choice on the room's screen", () => {
  it("says beside each level where its die could reach from here", () => {
    render(tree(race({ activeTeamId: "team-alpha" })));
    const levels = within(
      screen.getByTestId("marhala-level-chips"),
    ).getAllByRole("listitem");
    const stations = levels.map((level) =>
      [...level.querySelectorAll("[data-kind]")].map(
        (chip) => `${chip.textContent}:${chip.getAttribute("data-kind")}`,
      ),
    );
    expect(stations).toEqual([
      ["10:up", "11:plain"],
      ["11:plain", "12:down", "13:down"],
      ["13:down", "14:plain", "15:plain"],
    ]);
  });
});
