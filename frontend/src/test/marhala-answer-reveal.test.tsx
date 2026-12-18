import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MatchGameplayRenderer } from "@/features/live-game-session/match/match-stage-router";
import {
  MARHALA_DICE_MS,
  MARHALA_MODE_KEY,
  MARHALA_STEP_MS,
  marhalaTurnBeatMs,
  type MarhalaTurn,
} from "@/features/live-game-session/match/marhala.presentation";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";

/**
 * المرحلة says what the answer was before it moves anything.
 *
 * The room's screen narrates a resolved turn from the moment it resolved, on
 * the server's clock: a miss is held with the answer, a right answer shows the
 * dice, then a hop per station, the ladder or slide, and where the token
 * stopped. The shared reveal card is not used here — المرحلة draws its own
 * beats — and the board never leaves the screen for any of them.
 *
 * Every value shown is written by the server onto a turn that has already
 * resolved. Nothing here grades an answer or decides when a question ended.
 */

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/matches/session-1",
}));

const RESOLVED_MS = Date.parse("2026-01-01T00:00:10.000Z");
const PROMPT = "ما اسم بطل لعبة GTA San Andreas؟";
const TEAMS = [
  { id: "team-alpha", name: "أسود الشمال", active: true },
  { id: "team-beta", name: "صقور الرياض", active: true },
];

const shared = (over: Record<string, unknown> = {}) => ({
  phase: "question",
  activeTeamId: "team-alpha",
  teamIdsJson: JSON.stringify(["team-alpha", "team-beta"]),
  positionsJson: JSON.stringify({ "team-alpha": 5, "team-beta": 1 }),
  turnNumber: 3,
  availableDifficultiesJson: JSON.stringify(["easy", "medium", "hard"]),
  movementRangesJson: JSON.stringify({
    easy: { min: 1, max: 2 },
    medium: { min: 2, max: 4 },
    hard: { min: 4, max: 6 },
  }),
  selectedDifficulty: "medium",
  deadlineAt: "2026-01-01T00:00:27.000Z",
  questionPrompt: JSON.stringify({ ar: PROMPT }),
  actorTeamId: "team-alpha",
  isActiveTeam: true,
  ...over,
});

const turn = (over: Partial<MarhalaTurn> = {}): MarhalaTurn => ({
  turnNumber: 3,
  teamId: "team-alpha",
  difficulty: "medium",
  correct: true,
  resolvedBy: "answer",
  submittedAnswer: "روكستار",
  correctAnswer: "روكستار",
  movement: 3,
  fromPosition: 5,
  baseLanding: 8,
  tile: "normal",
  finalLanding: 8,
  resolvedAt: new Date(RESOLVED_MS).toISOString(),
  ...over,
});

/**
 * The state right after `record` resolved: the other team's level choice,
 * with the mover already at its final station, as the server projects it.
 */
const after = (record: MarhalaTurn, over: Record<string, unknown> = {}) =>
  shared({
    phase: "difficulty-choice",
    activeTeamId: "team-beta",
    turnNumber: 4,
    selectedDifficulty: null,
    questionPrompt: null,
    deadlineAt: "2026-01-01T00:00:40.000Z",
    actorTeamId: "team-alpha",
    isActiveTeam: false,
    isAssignedActor: false,
    positionsJson: JSON.stringify({
      "team-alpha": record.finalLanding ?? record.fromPosition ?? 5,
      "team-beta": 1,
    }),
    revealQuestionJson: JSON.stringify({ prompt: { ar: PROMPT } }),
    lastTurnJson: JSON.stringify(record),
    ...over,
  });

const snapshot = (modeState: Record<string, unknown>, nowMs: number) =>
  ({
    sessionId: "session-1",
    revision: 4,
    serverTimestamp: new Date(nowMs).toISOString(),
    teams: TEAMS,
    participants: [
      { id: "p-1", displayName: "مُعاذ", teamId: "team-alpha", role: "player" },
      { id: "p-2", displayName: "نورة", teamId: "team-beta", role: "player" },
    ],
    availableActions: [],
    gameplay: {
      runtimeId: "runtime-1",
      sessionId: "session-1",
      revision: 4,
      mode: { key: MARHALA_MODE_KEY, version: 1, stateSchemaVersion: 1 },
      status: "round-active",
      availableActions: ["mode:submit-marhala-answer"],
      activeRound: {
        id: "round-1",
        sequence: 1,
        status: "active",
        modeState,
      },
      modeState,
      transitions: [],
    },
  }) as unknown as LiveSessionSnapshot;

/**
 * One screen at `elapsedMs` after the turn resolved. The snapshot arrived at
 * the moment it resolved; the session clock has moved on by `elapsedMs`.
 */
const tree = (
  modeState: Record<string, unknown>,
  actor: "shared-screen" | "participant",
  elapsedMs = 0,
) => (
  <LiveSessionClockContext.Provider value={RESOLVED_MS + elapsedMs}>
    <LiveSessionContext.Provider
      value={
        {
          snapshot: snapshot(modeState, RESOLVED_MS),
          snapshotReceivedAtMs: RESOLVED_MS,
          connection: "connected",
          connectionEpoch: 1,
          presentationReady: vi.fn().mockResolvedValue(undefined),
          presentationReadySocket: vi.fn().mockResolvedValue(undefined),
          gameplayCommand: vi.fn().mockResolvedValue(undefined),
          resync: vi.fn(),
          sessionId: "session-1",
        } as never
      }
    >
      <MatchGameplayRenderer actor={actor} />
    </LiveSessionContext.Provider>
  </LiveSessionClockContext.Provider>
);

const tokenAt = (teamId: string) =>
  screen.getByTestId(`marhala-token-${teamId}`).getAttribute("data-position");

const miss = (over: Partial<MarhalaTurn> = {}) => {
  const record = turn({
    correct: false,
    submittedAnswer: "إجابة خاطئة",
    ...over,
  });
  delete record.movement;
  delete record.baseLanding;
  delete record.finalLanding;
  delete record.tile;
  return record;
};

describe("المرحلة narrates a resolved turn on the room's screen", () => {
  it("shows the dice first, then the hops, then where it stopped, on one board", () => {
    const record = turn();
    const view = render(tree(shared(), "shared-screen"));
    const board = screen.getByTestId("marhala-board");
    expect(screen.getByTestId("marhala-tv-question")).toBeInTheDocument();

    // The dice: the answer was right, and nothing has moved yet.
    view.rerender(tree(after(record), "shared-screen", 0));
    const move = screen.getByTestId("marhala-tv-move");
    expect(move).toHaveTextContent("صح عليهم! طلع لهم 3");
    expect(move).toHaveTextContent("روكستار");
    expect(tokenAt("team-alpha")).toBe("5");
    // The shared reveal card is not المرحلة's: it draws its own beats.
    expect(screen.queryByTestId("question-reveal")).toBeNull();
    // The clock of a question that has resolved is gone.
    expect(screen.queryByTestId("ring-timer")).toBeNull();

    // A hop per station: the second hop stands on 7.
    view.rerender(
      tree(after(record), "shared-screen", MARHALA_DICE_MS + MARHALA_STEP_MS),
    );
    expect(tokenAt("team-alpha")).toBe("7");

    // Settled on the server's landing.
    view.rerender(
      tree(
        after(record),
        "shared-screen",
        MARHALA_DICE_MS + 3 * MARHALA_STEP_MS + 100,
      ),
    );
    expect(screen.getByTestId("marhala-tv-move")).toBeInTheDocument();
    expect(tokenAt("team-alpha")).toBe("8");

    // The narration over, the next team's level choice takes the screen.
    view.rerender(
      tree(after(record), "shared-screen", marhalaTurnBeatMs(record)),
    );
    expect(screen.queryByTestId("marhala-tv-move")).toBeNull();
    expect(screen.getByTestId("marhala-tv-level")).toBeInTheDocument();
    expect(tokenAt("team-alpha")).toBe("8");

    // The board was never torn down for any beat.
    expect(screen.getByTestId("marhala-board")).toBe(board);
  });

  it("names the ladder before the token leaves the station it landed on", () => {
    // 4 + 2 = 6, a ladder to 11.
    const record = turn({
      difficulty: "easy",
      movement: 2,
      fromPosition: 4,
      baseLanding: 6,
      tile: "boost",
      finalLanding: 11,
    });
    render(
      tree(
        after(record),
        "shared-screen",
        MARHALA_DICE_MS + 2 * MARHALA_STEP_MS + 100,
      ),
    );
    expect(screen.getByTestId("marhala-tv-move")).toHaveTextContent(
      "قفزة! طلعوا لـ 11",
    );
  });

  it("holds a wrong answer with the right one, and moves nothing at all", () => {
    const record = miss();
    const view = render(tree(after(record), "shared-screen", 0));
    const wrong = screen.getByTestId("marhala-tv-wrong");
    expect(wrong).toHaveTextContent(PROMPT);
    expect(wrong).toHaveTextContent("روكستار");
    expect(wrong).toHaveTextContent("غلطوا، ما يتحركون");
    expect(screen.queryByTestId("marhala-tv-move")).toBeNull();
    expect(tokenAt("team-alpha")).toBe("5");

    // Nothing moved, so no movement follows the miss.
    view.rerender(
      tree(after(record), "shared-screen", marhalaTurnBeatMs(record) - 100),
    );
    expect(screen.getByTestId("marhala-tv-wrong")).toBeInTheDocument();
    view.rerender(
      tree(after(record), "shared-screen", marhalaTurnBeatMs(record)),
    );
    expect(screen.queryByTestId("marhala-tv-wrong")).toBeNull();
    expect(screen.queryByTestId("marhala-tv-move")).toBeNull();
    expect(tokenAt("team-alpha")).toBe("5");
  });

  it("invents no submission for a timeout", () => {
    render(
      tree(
        after(
          miss({
            resolvedBy: "timeout",
            submittedAnswer: null,
          }),
        ),
        "shared-screen",
      ),
    );
    const wrong = screen.getByTestId("marhala-tv-wrong");
    expect(wrong).toHaveTextContent("خلص وقتهم، ما يتحركون");
    expect(wrong).toHaveTextContent("روكستار");
  });
});

describe("the phones follow the same beat", () => {
  it("gives the mover's phone the dice, then where it stopped, with no stale controls", () => {
    const record = turn();
    const view = render(tree(shared({ isAssignedActor: true }), "participant"));
    // The answer field is there while the question is live.
    expect(screen.getByLabelText("الإجابة")).toBeInTheDocument();

    view.rerender(tree(after(record), "participant", 0));
    const throwScreen = screen.getByTestId("marhala-phone-throw");
    expect(throwScreen).toHaveAttribute("data-rolled", "3");
    expect(throwScreen).toHaveTextContent("طلع لكم 3");
    // No stale controls survive into the narration, and no clock.
    expect(screen.queryByTestId("marhala-roll")).toBeNull();
    expect(screen.queryByLabelText("الإجابة")).toBeNull();
    expect(screen.queryByTestId("ring-timer")).toBeNull();

    view.rerender(
      tree(
        after(record),
        "participant",
        MARHALA_DICE_MS + 3 * MARHALA_STEP_MS + 100,
      ),
    );
    const moved = screen.getByTestId("marhala-phone-moved");
    expect(moved).toHaveTextContent("صرتوا على 8");
    expect(moved).toHaveTextContent("باقي لكم 13 خطوة");
    expect(screen.queryByRole("button")).toBeNull();
    // And no full-screen loader took the page.
    expect(screen.queryByTestId("akwaan-loader")).toBeNull();
  });

  it("tells the mover's phone about a ladder and a slide", () => {
    const ladder = turn({
      difficulty: "easy",
      movement: 2,
      fromPosition: 4,
      baseLanding: 6,
      tile: "boost",
      finalLanding: 11,
    });
    const settledAt = (record: MarhalaTurn) => marhalaTurnBeatMs(record) - 100;
    const view = render(tree(after(ladder), "participant", settledAt(ladder)));
    expect(screen.getByTestId("marhala-phone-up")).toHaveTextContent(
      "صرتوا على 11",
    );

    // 9 + 3 = 12, a slide to 5.
    const slide = turn({
      movement: 3,
      fromPosition: 9,
      baseLanding: 12,
      tile: "trap",
      finalLanding: 5,
    });
    view.rerender(tree(after(slide), "participant", settledAt(slide)));
    expect(screen.getByTestId("marhala-phone-down")).toHaveTextContent(
      "رجعتوا لـ 5",
    );
  });

  it("gives the mover's phone the right answer on a miss", () => {
    render(tree(after(miss()), "participant", 0));
    const wrong = screen.getByTestId("marhala-phone-wrong");
    expect(wrong).toHaveTextContent("ما تتحركون");
    expect(wrong).toHaveTextContent("روكستار");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("tells the other team's phone it is their turn after a miss", () => {
    const other = { actorTeamId: "team-beta", isActiveTeam: true };
    const view = render(tree(after(miss(), other), "participant", 0));
    const next = screen.getByTestId("marhala-phone-next");
    expect(next).toHaveTextContent("جاكم الدور");
    expect(next).toHaveTextContent("أسود الشمال غلطوا");
    expect(screen.queryByTestId("marhala-difficulty-easy")).toBeNull();

    // A right answer is the mover's to watch: the other team waits.
    view.rerender(tree(after(turn(), other), "participant", 0));
    expect(screen.getByTestId("marhala-phone-waiting")).toHaveTextContent(
      "الدور على أسود الشمال",
    );
  });
});
