import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

beforeAll(() => {
  window.HTMLMediaElement.prototype.load = vi.fn();
  window.HTMLMediaElement.prototype.play = vi
    .fn()
    .mockImplementation(() => Promise.resolve());
  window.HTMLMediaElement.prototype.pause = vi.fn();
});

/** The server's clock when the snapshot was sent, and when it arrived. */
const SERVER_NOW = "2026-01-01T00:00:10.000Z";
const SERVER_NOW_MS = Date.parse(SERVER_NOW);

const mocks = vi.hoisted(() => ({
  gameplay: undefined as unknown,
  gameplayCommand: vi.fn(),
  connection: "connected" as string,
  /** The device clock. The snapshot arrived at `SERVER_NOW` on it. */
  nowMs: Date.parse("2026-01-01T00:00:10.000Z"),
  reducedMotion: false,
}));

// The clock is frozen the way the host-screen bench freezes it: the snapshot's
// server timestamp and its arrival agree, so the server's "now" is `nowMs`.
vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("@/features/live-game-session/hooks/live-session-clock-context")
    >()),
    useLiveSessionClock: () => mocks.nowMs,
  }),
);

vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    snapshot: {
      sessionId: "session-1",
      gameplay: mocks.gameplay,
      serverTimestamp: "2026-01-01T00:00:10.000Z",
      teams: [
        { id: "team-alpha", name: "ألفا" },
        { id: "team-beta", name: "بيتا" },
      ],
      participants: [],
    },
    snapshotReceivedAtMs: Date.parse("2026-01-01T00:00:10.000Z"),
    gameplayCommand: mocks.gameplayCommand,
    connection: mocks.connection,
  }),
}));

import { MarhalaScreen } from "@/features/live-game-session/components/marhala-screen";
import { MarhalaPhonePanel } from "@/features/live-game-session/components/marhala-phone-panel";
import { MatchGameplayRenderer } from "@/features/live-game-session/match/match-stage-router";
import {
  MARHALA_DICE_MS,
  MARHALA_LADDER_MS,
  MARHALA_MODE_KEY,
  MARHALA_STEP_MS,
} from "@/features/live-game-session/match/marhala.presentation";

/**
 * "المرحلة" as the room and the players see it.
 *
 * The two views have different jobs and are tested as such: the shared screen must
 * keep the board readable and never claim anything the projection did not say, and
 * a phone must offer exactly the control the server authorized this actor for —
 * never one it merely knows the name of.
 */

const DEADLINE = "2026-01-01T00:00:40.000Z";
const ago = (ms: number) => new Date(SERVER_NOW_MS - ms).toISOString();
const ahead = (ms: number) => new Date(SERVER_NOW_MS + ms).toISOString();

/** The shared projection: what `publicState` publishes with no actor. */
const sharedState = (overrides: Record<string, unknown> = {}) => ({
  phase: "difficulty-choice",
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
  ...overrides,
});

/** A question open, with the landings its band could produce. */
const questionState = (overrides: Record<string, unknown> = {}) =>
  sharedState({
    phase: "question",
    selectedDifficulty: "medium",
    possibleLandingsJson: JSON.stringify([7, 8, 9]),
    deadlineAt: DEADLINE,
    questionPrompt: JSON.stringify({ ar: "ما اسم هذه اللعبة؟" }),
    questionScopeId: "scope-gta",
    questionContentItemId: "item-1",
    ...overrides,
  });

const OPTIONS = [
  { id: "opt-a", label: { ar: "Uroboros" } },
  { id: "opt-b", label: { ar: "Las Plagas" } },
  { id: "opt-c", label: { ar: "T-Virus" } },
  { id: "opt-d", label: { ar: "G-Virus" } },
];

/** A right answer waiting for «ارموا النرد». */
const rollingState = (overrides: Record<string, unknown> = {}) =>
  sharedState({
    phase: "rolling",
    selectedDifficulty: "medium",
    possibleLandingsJson: JSON.stringify([7, 8, 9]),
    deadlineAt: ahead(4_000),
    pendingTurnJson: JSON.stringify({
      turnNumber: 3,
      teamId: "team-alpha",
      difficulty: "medium",
      correct: true,
      resolvedBy: "answer",
      correctAnswer: "Las Plagas",
      resolvedAt: ago(1_000),
    }),
    ...overrides,
  });

const runtime = (modeState: Record<string, unknown>, actions: string[] = []) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: MARHALA_MODE_KEY, version: 1, stateSchemaVersion: 1 },
    status: "round-active",
    revision: 4,
    availableActions: actions,
    activeRound: { id: "round-1", sequence: 1, status: "active", modeState },
    modeState,
  }) as never;

/** Which station a team's token is currently drawn on, straight from the DOM. */
const tokenTile = (teamId: string): number | undefined => {
  const token = screen.queryByTestId(`marhala-token-${teamId}`);
  const position = token?.getAttribute("data-position");
  return position ? Number(position) : undefined;
};

beforeEach(() => {
  mocks.gameplay = undefined;
  mocks.gameplayCommand.mockReset();
  mocks.connection = "connected";
  mocks.nowMs = SERVER_NOW_MS;
  mocks.reducedMotion = false;
  window.matchMedia = ((query: string) => ({
    matches: mocks.reducedMotion && query.includes("reduce"),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as never;
});

describe("routing a live المرحلة runtime", () => {
  it("gives the shared screen the board rather than the unsupported notice", () => {
    mocks.gameplay = runtime(sharedState());
    render(<MatchGameplayRenderer actor="shared-screen" />);
    expect(screen.getByTestId("marhala-tv-level")).toBeInTheDocument();
    expect(screen.getByTestId("marhala-board")).toBeInTheDocument();
    expect(screen.queryByTestId("runtime-renderer-missing")).toBeNull();
  });

  it("gives a phone the input surface, not the board", () => {
    mocks.gameplay = runtime(
      { ...sharedState(), actorTeamId: "team-alpha", isActiveTeam: true },
      ["mode:choose-marhala-difficulty"],
    );
    render(<MatchGameplayRenderer actor="participant" />);
    expect(screen.getByTestId("marhala-phone-level")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-board")).toBeNull();
  });

  it("routes by the runtime's key, never by the World it is played in", () => {
    // The same key from any World reaches the same screen; an unknown key still
    // says so rather than being mapped onto Marhala.
    mocks.gameplay = runtime(sharedState());
    const { rerender } = render(<MatchGameplayRenderer actor="controller" />);
    expect(screen.getByTestId("marhala-tv-level")).toBeInTheDocument();

    mocks.gameplay = {
      ...(runtime(sharedState()) as unknown as Record<string, unknown>),
      mode: { key: "not-a-mechanic", version: 1, stateSchemaVersion: 1 },
    };
    rerender(<MatchGameplayRenderer actor="controller" />);
    expect(screen.getByTestId("runtime-renderer-missing")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-tv-level")).toBeNull();
  });
});

describe("the shared screen during the decision", () => {
  const renderScreen = (state = sharedState()) =>
    render(<MarhalaScreen runtime={runtime(state)} />);

  it("shows the board, both positions and the question to the room", () => {
    renderScreen();
    const level = screen.getByTestId("marhala-tv-level");
    expect(level).toHaveTextContent("وش تختارون؟");
    expect(within(level).getByTestId("marhala-board")).toBeInTheDocument();
    expect(tokenTile("team-alpha")).toBe(5);
    expect(tokenTile("team-beta")).toBe(1);
    expect(level).toHaveTextContent("ألفا");
    expect(level).toHaveTextContent("بيتا");
  });

  it("names the three levels by the die each one rolls", () => {
    renderScreen();
    const chips = screen.getByTestId("marhala-level-chips");
    expect(chips).toHaveTextContent("سهل");
    expect(chips).toHaveTextContent("النرد 1 أو 2");
    expect(chips).toHaveTextContent("النرد 2 إلى 4");
    expect(chips).toHaveTextContent("النرد 4 إلى 6");
  });

  it("reads the dice from the server's ranges, not from the band's name", () => {
    renderScreen(
      sharedState({
        movementRangesJson: JSON.stringify({
          easy: { min: 5, max: 9 },
          medium: { min: 2, max: 4 },
          hard: { min: 1, max: 2 },
        }),
      }),
    );
    expect(screen.getByTestId("marhala-level-chips")).toHaveTextContent(
      "النرد 5 إلى 9",
    );
  });

  it("strikes out a level the server has run out of, without hiding it", () => {
    renderScreen(
      sharedState({
        availableDifficultiesJson: JSON.stringify(["easy", "medium"]),
      }),
    );
    const chips = [
      ...screen.getByTestId("marhala-level-chips").children,
    ] as HTMLElement[];
    expect(chips).toHaveLength(3);
    const hard = chips.find((chip) => chip.textContent?.includes("صعب"))!;
    const easy = chips.find((chip) => chip.textContent?.includes("سهل"))!;
    expect(hard.className).toContain("line-through");
    expect(easy.className).not.toContain("line-through");
  });

  it("shows no question and rings no stations before a band is committed", () => {
    renderScreen();
    expect(screen.queryByTestId("marhala-tv-question")).toBeNull();
    expect(
      document.querySelector("[data-testid^='marhala-candidate-']"),
    ).toBeNull();
  });
});

describe("the shared screen with a question open", () => {
  it("keeps the board and puts the prompt on top", () => {
    render(<MarhalaScreen runtime={runtime(questionState())} />);
    const question = screen.getByTestId("marhala-tv-question");
    expect(question).toHaveTextContent("ما اسم هذه اللعبة؟");
    expect(within(question).getByTestId("marhala-board")).toBeInTheDocument();
    // The decision is over; its comparison is gone rather than lingering.
    expect(screen.queryByTestId("marhala-level-chips")).toBeNull();
  });

  it("rings the stations the chosen band could reach", () => {
    render(<MarhalaScreen runtime={runtime(questionState())} />);
    for (const position of [7, 8, 9]) {
      expect(
        screen.getByTestId(`marhala-candidate-${position}`),
      ).toBeInTheDocument();
    }
    expect(screen.queryByTestId("marhala-candidate-10")).toBeNull();
  });

  it("shows the four choices across the top, none of them marked", () => {
    render(
      <MarhalaScreen
        runtime={runtime(
          questionState({ questionOptionsJson: JSON.stringify(OPTIONS) }),
        )}
      />,
    );
    const row = screen.getByTestId("marhala-options");
    expect(row).toHaveTextContent("Las Plagas");
    for (const option of OPTIONS) {
      expect(screen.getByTestId(`marhala-option-${option.id}`)).toHaveAttribute(
        "data-state",
        "plain",
      );
    }
  });

  it("counts down from the server's own deadline", () => {
    render(<MarhalaScreen runtime={runtime(questionState())} />);
    // 30 seconds between the snapshot's server timestamp and the deadline.
    expect(screen.getByTestId("marhala-timer")).toHaveTextContent("30");
  });

  it("shows a light preparing state if a reconnect lands on a pending draw", () => {
    render(
      <MarhalaScreen
        runtime={runtime(
          sharedState({
            phase: "question-pending",
            selectedDifficulty: "hard",
          }),
        )}
      />,
    );
    const pending = screen.getByTestId("marhala-tv-pending");
    expect(pending).toHaveTextContent("نجهّز السؤال…");
    expect(pending).toHaveTextContent("ألفا على 5");
    // The board stays; no question is fabricated.
    expect(within(pending).getByTestId("marhala-board")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-tv-question")).toBeNull();
  });

  it("waits for the throw after a right answer, with the answer and no roll", () => {
    render(<MarhalaScreen runtime={runtime(rollingState())} />);
    const roll = screen.getByTestId("marhala-tv-roll");
    expect(roll).toHaveTextContent("صح عليهم!");
    expect(roll).toHaveTextContent("Las Plagas");
    expect(roll).toHaveTextContent("يرمون النرد");
    // The token has not moved: the roll is the server's, and it has none yet.
    expect(tokenTile("team-alpha")).toBe(5);
  });
});

describe("the count before the first choice", () => {
  const counting = () =>
    sharedState({
      turnNumber: 1,
      positionsJson: JSON.stringify({ "team-alpha": 1, "team-beta": 1 }),
      visibleFrom: ahead(1_700),
    });

  it("counts the room in on the server's clock", () => {
    render(<MarhalaScreen runtime={runtime(counting())} />);
    expect(screen.getByTestId("marhala-tv-count")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-tv-level")).toBeNull();
  });

  it("counts on the phones too", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(
          { ...counting(), actorTeamId: "team-alpha", isActiveTeam: true },
          ["mode:choose-marhala-difficulty"],
        )}
      />,
    );
    expect(screen.getByTestId("marhala-phone-count")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-difficulty-easy")).toBeNull();
  });

  it("goes straight to the choice once the count is over", () => {
    render(
      <MarhalaScreen
        runtime={runtime({ ...counting(), visibleFrom: ago(1) })}
      />,
    );
    expect(screen.queryByTestId("marhala-tv-count")).toBeNull();
    expect(screen.getByTestId("marhala-tv-level")).toBeInTheDocument();
  });

  it("never counts again once a turn has been played", () => {
    render(
      <MarhalaScreen
        runtime={runtime({
          ...counting(),
          lastTurnJson: JSON.stringify({
            turnNumber: 1,
            teamId: "team-beta",
            difficulty: "easy",
            correct: false,
            resolvedBy: "answer",
          }),
        })}
      />,
    );
    expect(screen.queryByTestId("marhala-tv-count")).toBeNull();
  });
});

/** A turn by ألفا that resolved `elapsedMs` before the server's now. */
const turn = (overrides: Record<string, unknown> = {}) => ({
  turnNumber: 3,
  teamId: "team-alpha",
  difficulty: "medium",
  correct: true,
  resolvedBy: "answer",
  movement: 3,
  fromPosition: 5,
  baseLanding: 8,
  tile: "normal",
  finalLanding: 8,
  resolvedAt: SERVER_NOW,
  ...overrides,
});

const MISS = {
  correct: false,
  movement: undefined,
  fromPosition: undefined,
  baseLanding: undefined,
  tile: undefined,
  finalLanding: undefined,
};

/**
 * The state right after a turn resolved: the next team is up, the positions are
 * already the server's final ones, and the record of the turn rides along.
 */
const resolvedState = (
  record: Record<string, unknown>,
  positions: Record<string, number>,
  overrides: Record<string, unknown> = {},
) =>
  sharedState({
    activeTeamId: "team-beta",
    turnNumber: 4,
    positionsJson: JSON.stringify(positions),
    lastTurnJson: JSON.stringify(turn(record)),
    ...overrides,
  });

/** Render the shared screen with the server's clock `elapsedMs` past resolution. */
const screenAt = (state: Record<string, unknown>, elapsedMs: number) => {
  mocks.nowMs = SERVER_NOW_MS + elapsedMs;
  return render(<MarhalaScreen runtime={runtime(state)} />);
};

describe("a missed turn on the shared screen", () => {
  it("reveals the miss and moves nobody", () => {
    screenAt(resolvedState(MISS, { "team-alpha": 5, "team-beta": 1 }), 1_000);
    const wrong = screen.getByTestId("marhala-tv-wrong");
    expect(wrong).toHaveTextContent("غلطوا، ما يتحركون");
    expect(tokenTile("team-alpha")).toBe(5);
    expect(screen.queryByTestId("marhala-tv-move")).toBeNull();
  });

  it("says the clock ran out when nothing was sent", () => {
    screenAt(
      resolvedState(
        { ...MISS, resolvedBy: "timeout" },
        { "team-alpha": 5, "team-beta": 1 },
      ),
      1_000,
    );
    expect(screen.getByTestId("marhala-tv-wrong")).toHaveTextContent(
      "خلص وقتهم، ما يتحركون",
    );
  });

  it("marks the right choice and the one they chose on the question it answered", () => {
    screenAt(
      resolvedState(
        {
          ...MISS,
          submittedOptionId: "opt-c",
          correctOptionId: "opt-b",
          correctAnswer: "Las Plagas",
        },
        { "team-alpha": 5, "team-beta": 1 },
        {
          revealQuestionJson: JSON.stringify({
            prompt: { ar: "وش اسم الطفيليات؟" },
            options: OPTIONS,
          }),
        },
      ),
      1_000,
    );
    const wrong = screen.getByTestId("marhala-tv-wrong");
    expect(wrong).toHaveTextContent("وش اسم الطفيليات؟");
    expect(screen.getByTestId("marhala-option-opt-b")).toHaveAttribute(
      "data-state",
      "right",
    );
    expect(screen.getByTestId("marhala-option-opt-c")).toHaveAttribute(
      "data-state",
      "wrong",
    );
    expect(screen.getByTestId("marhala-option-opt-a")).toHaveAttribute(
      "data-state",
      "plain",
    );
  });

  it("names the answer of a typed question it missed", () => {
    screenAt(
      resolvedState(
        { ...MISS, correctAnswer: "جي تي إي" },
        { "team-alpha": 5, "team-beta": 1 },
      ),
      1_000,
    );
    expect(screen.getByTestId("marhala-tv-wrong")).toHaveTextContent(
      "الجواب جي تي إي",
    );
  });

  it("hands the screen to the next turn once the reveal is over", () => {
    screenAt(resolvedState(MISS, { "team-alpha": 5, "team-beta": 1 }), 3_000);
    expect(screen.queryByTestId("marhala-tv-wrong")).toBeNull();
    expect(screen.getByTestId("marhala-tv-level")).toBeInTheDocument();
  });
});

describe("a move narrated on the shared screen", () => {
  /** 4 → 6 on a roll of 2, then the ladder to 11. */
  const LADDER = {
    movement: 2,
    fromPosition: 4,
    baseLanding: 6,
    tile: "boost",
    finalLanding: 11,
  };
  const ladderState = () =>
    resolvedState(LADDER, { "team-alpha": 11, "team-beta": 1 });

  it("rolls the dice with the token still where it was", () => {
    screenAt(ladderState(), 500);
    expect(screen.getByTestId("marhala-tv-move")).toBeInTheDocument();
    expect(tokenTile("team-alpha")).toBe(4);
    expect(screen.queryByTestId("marhala-route-lit")).toBeNull();
  });

  it("walks one station per hop, on the server's clock", () => {
    const path: number[] = [];
    for (
      let elapsed = 0;
      elapsed < MARHALA_DICE_MS + 2 * MARHALA_STEP_MS + MARHALA_LADDER_MS + 1_000;
      elapsed += 100
    ) {
      const { unmount } = screenAt(ladderState(), elapsed);
      const at = tokenTile("team-alpha")!;
      if (path.at(-1) !== at) path.push(at);
      unmount();
    }
    // Walked 5 → 6, and only then the ladder's destination. Never a jump
    // straight to 11 just because the server had already committed it.
    expect(path).toEqual([4, 5, 6, 11]);
  });

  it("lights the ladder while the token climbs it, and says where it went", () => {
    screenAt(ladderState(), MARHALA_DICE_MS + 2 * MARHALA_STEP_MS + 100);
    expect(screen.getByTestId("marhala-route-lit")).toBeInTheDocument();
    expect(screen.getByTestId("marhala-tv-move")).toHaveTextContent(
      "قفزة! طلعوا لـ 11",
    );
    expect(screen.getByTestId("marhala-tv-move")).toHaveTextContent(
      "باقي لهم 10 خطوات للنهاية",
    );
  });

  it("names a slide, the roll and where the roll had landed", () => {
    screenAt(
      resolvedState(
        {
          movement: 3,
          fromPosition: 9,
          baseLanding: 12,
          tile: "trap",
          finalLanding: 5,
        },
        { "team-alpha": 5, "team-beta": 1 },
      ),
      MARHALA_DICE_MS + 3 * MARHALA_STEP_MS + 100,
    );
    const move = screen.getByTestId("marhala-tv-move");
    expect(move).toHaveTextContent("زحلقة! نزلوا لـ 5");
    expect(move).toHaveTextContent("طلع لهم 3 ووقفوا على 12");
    expect(move).toHaveTextContent("نزلوا 7 خطوات");
    expect(tokenTile("team-alpha")).toBe(5);
  });

  it("names a plain move by the server's roll", () => {
    screenAt(
      resolvedState(
        { correctAnswer: "جي تي إي" },
        { "team-alpha": 8, "team-beta": 1 },
      ),
      MARHALA_DICE_MS + 3 * MARHALA_STEP_MS + 100,
    );
    const move = screen.getByTestId("marhala-tv-move");
    expect(move).toHaveTextContent("صح عليهم! طلع لهم 3");
    expect(move).toHaveTextContent("الجواب جي تي إي");
    expect(tokenTile("team-alpha")).toBe(8);
  });

  it("calls the finish when the move reaches it", () => {
    screenAt(
      resolvedState(
        {
          movement: 4,
          fromPosition: 18,
          baseLanding: 21,
          tile: "finish",
          finalLanding: 21,
        },
        { "team-alpha": 21, "team-beta": 1 },
      ),
      MARHALA_DICE_MS + 3 * MARHALA_STEP_MS + 100,
    );
    const move = screen.getByTestId("marhala-tv-move");
    expect(move).toHaveTextContent("وصلوا النهاية!");
    expect(move).toHaveTextContent("ما لحقوا");
  });

  it("lands on the same beat on every screen, whenever it mounted", () => {
    // The beat is a pure function of the server's clock: a screen that reloads
    // mid-move picks the move up exactly where the others are.
    const elapsed = MARHALA_DICE_MS + MARHALA_STEP_MS / 2;
    const first = screenAt(ladderState(), elapsed);
    const seen = tokenTile("team-alpha");
    first.unmount();
    screenAt(ladderState(), elapsed);
    expect(tokenTile("team-alpha")).toBe(seen);
    expect(seen).toBe(5);
  });

  it("shows the authoritative position once the narration is over", () => {
    screenAt(ladderState(), 30_000);
    expect(screen.queryByTestId("marhala-tv-move")).toBeNull();
    expect(screen.getByTestId("marhala-tv-level")).toBeInTheDocument();
    expect(tokenTile("team-alpha")).toBe(11);
  });

  it("narrates nothing for a record without a resolution time", () => {
    // An older record, or one from before batch 5: no invented starting tile.
    screenAt(
      resolvedState(
        { ...LADDER, resolvedAt: undefined },
        { "team-alpha": 11, "team-beta": 1 },
      ),
      500,
    );
    expect(screen.queryByTestId("marhala-tv-move")).toBeNull();
    expect(tokenTile("team-alpha")).toBe(11);
  });

  it("dispatches nothing while narrating, so no turn depends on a timer", () => {
    for (let elapsed = 0; elapsed < 6_000; elapsed += 250) {
      screenAt(ladderState(), elapsed).unmount();
    }
    // Turn advancement, scoring, the next question and the tile resolution all
    // happened server-side before this screen ever saw the turn.
    expect(mocks.gameplayCommand).not.toHaveBeenCalled();
  });

  it("animates the hop, and holds it still under reduced motion", () => {
    const hopping = MARHALA_DICE_MS + 10;
    const { unmount } = screenAt(ladderState(), hopping);
    expect(
      screen.getByTestId("marhala-token-team-alpha").style.transition,
    ).not.toBe("");
    unmount();
    mocks.reducedMotion = true;
    screenAt(ladderState(), hopping);
    expect(screen.getByTestId("marhala-token-team-alpha").style.transition).toBe(
      "",
    );
    // Still on the same beat: reduced motion changes how, never where.
    expect(tokenTile("team-alpha")).toBe(5);
  });
});

describe("the race ending", () => {
  const completed = () =>
    sharedState({
      phase: "completed",
      positionsJson: JSON.stringify({ "team-alpha": 21, "team-beta": 9 }),
      resultJson: JSON.stringify({
        winnerTeamId: "team-alpha",
        endedBy: "finish",
        positions: { "team-alpha": 21, "team-beta": 9 },
        turnsPlayed: 7,
      }),
    });

  it("leaves the shared screen to the result stage", () => {
    const { container } = render(
      <MarhalaScreen runtime={runtime(completed())} />,
    );
    // Only the screen's empty root is left: the result stage draws the end.
    expect(container.firstElementChild).toBeEmptyDOMElement();
  });

  it("points a phone at the screen", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime({
          ...completed(),
          actorTeamId: "team-alpha",
          isActiveTeam: true,
        })}
      />,
    );
    expect(screen.getByTestId("marhala-phone-completed")).toHaveTextContent(
      "النتيجة على الشاشة",
    );
  });
});

describe("the active team's phone", () => {
  const activeState = (overrides: Record<string, unknown> = {}) => ({
    ...sharedState(overrides),
    actorTeamId: "team-alpha",
    isActiveTeam: true,
  });

  it("offers the three bands with their dice and the stations they reach", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(activeState(), ["mode:choose-marhala-difficulty"])}
      />,
    );
    expect(screen.getByTestId("marhala-phone-level")).toBeInTheDocument();
    const easy = screen.getByTestId("marhala-difficulty-easy");
    expect(easy).toHaveTextContent("لو صح، تتقدمون 1 أو 2");
    // From 5: سهل reaches 6 or 7.
    expect(easy).toHaveTextContent("67");
    expect(screen.getByTestId("marhala-difficulty-medium")).toHaveTextContent(
      "لو صح، تتقدمون 2 إلى 4",
    );
    const hard = screen.getByTestId("marhala-difficulty-hard");
    expect(hard).toHaveTextContent("لو صح، تتقدمون 4 إلى 6");
    // Station 10 is a ladder: said by its kind, not only its colour.
    expect(hard.querySelector("[data-kind='up']")).toHaveTextContent("10");
    // The phone is an input surface: no board on it.
    expect(screen.queryByTestId("marhala-board")).toBeNull();
  });

  it("sends the chosen band at once, through the existing command client", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(activeState(), ["mode:choose-marhala-difficulty"])}
      />,
    );
    fireEvent.click(screen.getByTestId("marhala-difficulty-hard"));
    expect(mocks.gameplayCommand).toHaveBeenCalledTimes(1);
    expect(mocks.gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "choose-marhala-difficulty",
      payload: { difficulty: "hard" },
    });
  });

  it("echoes the assignment it was handed, so a stale phone is refused", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(
          { ...activeState(), ownAssignmentSequence: 3 },
          ["mode:choose-marhala-difficulty"],
        )}
      />,
    );
    fireEvent.click(screen.getByTestId("marhala-difficulty-easy"));
    expect(mocks.gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "choose-marhala-difficulty",
      payload: { difficulty: "easy", assignmentSequence: 3 },
    });
  });

  it("cannot dispatch a band the server marked unavailable", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(
          activeState({
            availableDifficultiesJson: JSON.stringify(["easy"]),
          }),
          ["mode:choose-marhala-difficulty"],
        )}
      />,
    );
    const hard = screen.getByTestId("marhala-difficulty-hard");
    expect(hard).toBeDisabled();
    expect(hard).toHaveTextContent("خلصت أسئلته");
    fireEvent.click(hard);
    expect(mocks.gameplayCommand).not.toHaveBeenCalled();
  });

  it("shows a teammate the same choice, read-only", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(
          { ...activeState(), isAssignedActor: false },
          ["mode:choose-marhala-difficulty"],
        )}
      />,
    );
    const medium = screen.getByTestId("marhala-difficulty-medium");
    expect(medium).toBeDisabled();
    expect(screen.getByTestId("marhala-phone-level")).toHaveTextContent(
      "القرار عند",
    );
    fireEvent.click(medium);
    expect(mocks.gameplayCommand).not.toHaveBeenCalled();
  });

  it("takes a typed answer, and sends no answers back down", () => {
    const { container } = render(
      <MarhalaPhonePanel
        runtime={runtime(
          { ...questionState(), actorTeamId: "team-alpha", isActiveTeam: true },
          ["mode:submit-marhala-answer"],
        )}
      />,
    );
    const form = screen.getByTestId("marhala-answer-form");
    expect(form).toHaveTextContent("ما اسم هذه اللعبة؟");
    expect(container).toHaveTextContent("سؤال متوسط");
    const input = container.querySelector("#marhala-answer") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "  جي تي إي " } });
    fireEvent.click(screen.getByTestId("marhala-answer-submit"));
    expect(mocks.gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "submit-marhala-answer",
      payload: { answer: "جي تي إي" },
    });
    expect(screen.getByTestId("marhala-phone-submitted")).toBeInTheDocument();
  });

  it("cannot choose a second band while the draw is pending", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(
          activeState({
            phase: "question-pending",
            selectedDifficulty: "hard",
          }),
          ["mode:choose-marhala-difficulty"],
        )}
      />,
    );
    expect(screen.getByTestId("marhala-phone-pending")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-phone-level")).toBeNull();
    expect(screen.queryByTestId("marhala-difficulty-hard")).toBeNull();
  });

  it("throws the dice on «ارموا النرد» after a right answer", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(
          { ...rollingState(), actorTeamId: "team-alpha", isActiveTeam: true },
          ["mode:roll-marhala-dice"],
        )}
      />,
    );
    const throwScreen = screen.getByTestId("marhala-phone-throw");
    expect(throwScreen).toHaveTextContent("يطلع لكم من 2 إلى 4");
    fireEvent.click(screen.getByTestId("marhala-roll"));
    expect(mocks.gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "roll-marhala-dice",
      payload: {},
    });
  });

  it("leaves the throw to the holder: a teammate sees who throws", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(
          {
            ...rollingState(),
            actorTeamId: "team-alpha",
            isActiveTeam: true,
            isAssignedActor: false,
          },
          ["mode:roll-marhala-dice"],
        )}
      />,
    );
    expect(screen.queryByTestId("marhala-roll")).toBeNull();
    expect(screen.getByTestId("marhala-roll-holder")).toHaveTextContent(
      "النرد عند",
    );
  });
});

describe("a phone while the room watches a turn", () => {
  const phoneAt = (
    state: Record<string, unknown>,
    teamId: "team-alpha" | "team-beta",
    elapsedMs: number,
  ) => {
    mocks.nowMs = SERVER_NOW_MS + elapsedMs;
    return render(
      <MarhalaPhonePanel
        runtime={runtime({
          ...state,
          actorTeamId: teamId,
          isActiveTeam: state.activeTeamId === teamId,
        })}
      />,
    );
  };
  const LADDER = {
    movement: 2,
    fromPosition: 4,
    baseLanding: 6,
    tile: "boost",
    finalLanding: 11,
  };

  it("shows the mover the server's roll, never a number of its own", () => {
    phoneAt(
      resolvedState(LADDER, { "team-alpha": 11, "team-beta": 1 }),
      "team-alpha",
      500,
    );
    const throwScreen = screen.getByTestId("marhala-phone-throw");
    expect(throwScreen).toHaveAttribute("data-rolled", "2");
    expect(throwScreen).toHaveTextContent("طلع لكم 2");
    expect(screen.queryByTestId("marhala-roll")).toBeNull();
  });

  it("tells the mover where the ladder took them", () => {
    phoneAt(
      resolvedState(LADDER, { "team-alpha": 11, "team-beta": 1 }),
      "team-alpha",
      MARHALA_DICE_MS + 2 * MARHALA_STEP_MS + 100,
    );
    const up = screen.getByTestId("marhala-phone-up");
    expect(up).toHaveTextContent("صرتوا على 11");
    expect(up).toHaveTextContent("باقي لكم 10 خطوات");
  });

  it("tells the mover where the slide dropped them", () => {
    phoneAt(
      resolvedState(
        {
          movement: 3,
          fromPosition: 9,
          baseLanding: 12,
          tile: "trap",
          finalLanding: 5,
        },
        { "team-alpha": 5, "team-beta": 1 },
      ),
      "team-alpha",
      MARHALA_DICE_MS + 3 * MARHALA_STEP_MS + 100,
    );
    expect(screen.getByTestId("marhala-phone-down")).toHaveTextContent(
      "رجعتوا لـ 5",
    );
  });

  it("tells the mover a plain move's station", () => {
    phoneAt(
      resolvedState({}, { "team-alpha": 8, "team-beta": 1 }),
      "team-alpha",
      MARHALA_DICE_MS + 3 * MARHALA_STEP_MS + 100,
    );
    expect(screen.getByTestId("marhala-phone-moved")).toHaveTextContent(
      "صرتوا على 8",
    );
  });

  it("tells the team that missed, with the answer", () => {
    phoneAt(
      resolvedState(
        { ...MISS, correctAnswer: "Las Plagas" },
        { "team-alpha": 5, "team-beta": 1 },
      ),
      "team-alpha",
      1_000,
    );
    const wrong = screen.getByTestId("marhala-phone-wrong");
    expect(wrong).toHaveTextContent("ما تتحركون");
    expect(wrong).toHaveTextContent("Las Plagas");
  });

  it("tells the other team the turn is theirs after a miss", () => {
    phoneAt(
      resolvedState(MISS, { "team-alpha": 5, "team-beta": 1 }),
      "team-beta",
      1_000,
    );
    const next = screen.getByTestId("marhala-phone-next");
    expect(next).toHaveTextContent("جاكم الدور");
    expect(next).toHaveTextContent("ألفا غلطوا");
  });
});

describe("what a phone can and cannot see", () => {
  it("renders only the fields the projection actually carries", () => {
    // The runtime keeps `acceptedAnswers` inside the question it drew and its
    // projection publishes a prompt instead — so there is nothing to leak. Even
    // handed a state that carried them, nothing here reads or prints them: a field
    // being expressible in a type is not permission to render it.
    const contaminated = {
      ...questionState(),
      actorTeamId: "team-alpha",
      isActiveTeam: true,
      acceptedAnswers: JSON.stringify(["جي تي إي", "GTA"]),
      questionAcceptedAnswers: "جي تي إي",
    };
    const { container } = render(
      <MarhalaPhonePanel
        runtime={runtime(contaminated, ["mode:submit-marhala-answer"])}
      />,
    );
    const text = container.textContent ?? "";
    expect(text).toContain("ما اسم هذه اللعبة؟");
    expect(text).not.toContain("جي تي إي");
    expect(text).not.toContain("GTA");
    expect(text).not.toContain("acceptedAnswers");
  });

  it("prints no raw technical label on a phone either", () => {
    const { container } = render(
      <MarhalaPhonePanel
        runtime={runtime(
          {
            ...sharedState({
              availableDifficultiesJson: JSON.stringify(["easy"]),
            }),
            actorTeamId: "team-alpha",
            isActiveTeam: true,
          },
          ["mode:choose-marhala-difficulty"],
        )}
      />,
    );
    const text = container.textContent ?? "";
    for (const leak of [
      "difficulty-choice",
      "marhalaDifficulty",
      "availableDifficulties",
      "isActiveTeam",
      "mode:choose-marhala-difficulty",
      "easy",
      "hard",
    ]) {
      expect(text).not.toContain(leak);
    }
  });

  it("prints no raw technical label on the shared screen", () => {
    const { container } = render(
      <MarhalaScreen
        runtime={runtime(
          sharedState({
            phase: "question-pending",
            selectedDifficulty: "hard",
          }),
        )}
      />,
    );
    const text = container.textContent ?? "";
    for (const leak of [
      "question-pending",
      "selectedDifficulty",
      "team-alpha",
      "hard",
    ]) {
      expect(text).not.toContain(leak);
    }
  });
});

describe("the opposing team's phone", () => {
  const opposingState = (overrides: Record<string, unknown> = {}) => ({
    ...sharedState(overrides),
    actorTeamId: "team-beta",
    isActiveTeam: false,
  });

  it("waits during the other team's decision", () => {
    render(<MarhalaPhonePanel runtime={runtime(opposingState(), [])} />);
    const waiting = screen.getByTestId("marhala-phone-waiting");
    expect(waiting).toHaveTextContent("الدور على ألفا");
    expect(waiting).toHaveTextContent("عيونكم على الشاشة");
    expect(waiting).toHaveTextContent("أنتم على 1");
    expect(screen.queryByTestId("marhala-phone-level")).toBeNull();
  });

  it("cannot choose a band even if the action name is present", () => {
    // Belt and braces: the server does not offer this action to a non-active
    // team, and the panel additionally refuses to render it without the server's
    // own `isActiveTeam`. Authorization is never the disabled attribute.
    render(
      <MarhalaPhonePanel
        runtime={runtime(opposingState(), ["mode:choose-marhala-difficulty"])}
      />,
    );
    expect(screen.queryByTestId("marhala-difficulty-easy")).toBeNull();
    expect(mocks.gameplayCommand).not.toHaveBeenCalled();
  });

  it("cannot answer the active team's question", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(
          { ...questionState(), actorTeamId: "team-beta", isActiveTeam: false },
          ["mode:submit-marhala-answer"],
        )}
      />,
    );
    expect(screen.queryByTestId("marhala-answer-form")).toBeNull();
    expect(screen.getByTestId("marhala-phone-waiting")).toHaveTextContent(
      "الدور على ألفا",
    );
  });

  it("cannot throw the active team's dice", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(
          { ...rollingState(), actorTeamId: "team-beta", isActiveTeam: false },
          ["mode:roll-marhala-dice"],
        )}
      />,
    );
    expect(screen.queryByTestId("marhala-roll")).toBeNull();
    expect(screen.getByTestId("marhala-phone-waiting")).toBeInTheDocument();
  });

  it("adopts the action set of whatever state it reconnects into", () => {
    const { rerender } = render(
      <MarhalaPhonePanel runtime={runtime(opposingState(), [])} />,
    );
    expect(screen.queryByTestId("marhala-phone-level")).toBeNull();

    // The turn passes: the same phone becomes the active one purely because the
    // server said so in the next snapshot.
    rerender(
      <MarhalaPhonePanel
        runtime={runtime(
          {
            ...sharedState({ activeTeamId: "team-beta" }),
            actorTeamId: "team-beta",
            isActiveTeam: true,
          },
          ["mode:choose-marhala-difficulty"],
        )}
      />,
    );
    expect(screen.getByTestId("marhala-phone-level")).toBeInTheDocument();
    expect(screen.getByTestId("marhala-difficulty-easy")).toBeEnabled();
  });
});

describe("multimodal question presentation (image, audio, text)", () => {
  const questionImage = () =>
    within(screen.getByTestId("marhala-question-image")).getByRole("img");

  it("renders pure text question without image or audio container", () => {
    render(
      <MarhalaScreen
        runtime={runtime(
          questionState({
            questionPrompt: JSON.stringify({
              ar: "ما اسم بطل لعبة GTA San Andreas؟",
            }),
          }),
        )}
      />,
    );
    expect(screen.getByTestId("marhala-tv-question")).toHaveTextContent(
      "ما اسم بطل لعبة GTA San Andreas؟",
    );
    expect(screen.queryByTestId("marhala-question-image")).toBeNull();
    expect(screen.queryByTestId("marhala-question-audio")).toBeNull();
  });

  it("renders image question with img element, alt text, and prompt on screen and phone", () => {
    const imageState = questionState({
      questionPrompt: JSON.stringify({ ar: "من هذه الشخصية؟" }),
      questionMediaJson: JSON.stringify({
        type: "image",
        url: "https://media.akwaan.com/images/tracer.webp",
        altText: "صورة ترايسر",
      }),
    });

    const { unmount } = render(<MarhalaScreen runtime={runtime(imageState)} />);
    expect(screen.getByTestId("marhala-tv-image")).toHaveTextContent(
      "من هذه الشخصية؟",
    );
    expect(questionImage()).toHaveAttribute(
      "src",
      "https://media.akwaan.com/images/tracer.webp",
    );
    expect(questionImage()).toHaveAttribute("alt", "صورة ترايسر");
    unmount();

    render(
      <MarhalaPhonePanel
        runtime={runtime(
          { ...imageState, actorTeamId: "team-alpha", isActiveTeam: true },
          ["mode:submit-marhala-answer"],
        )}
      />,
    );
    expect(screen.getByTestId("marhala-question-image")).toHaveAttribute(
      "src",
      "https://media.akwaan.com/images/tracer.webp",
    );
  });

  it("handles image error gracefully without crashing", () => {
    render(
      <MarhalaScreen
        runtime={runtime(
          questionState({
            questionPrompt: JSON.stringify({ ar: "من هذه الشخصية؟" }),
            questionMediaJson: JSON.stringify({
              type: "image",
              url: "https://media.akwaan.com/images/broken.webp",
            }),
          }),
        )}
      />,
    );
    fireEvent.error(questionImage());
    expect(screen.getByTestId("marhala-image-unavailable")).toHaveTextContent(
      "ما قدرنا نحمّل الصورة",
    );
  });

  it("renders audio question with playback controls on screen and phone", () => {
    const audioState = questionState({
      questionPrompt: JSON.stringify({ ar: "صوت أي شخصية هذا؟" }),
      questionMediaJson: JSON.stringify({
        type: "audio",
        url: "https://media.akwaan.com/audio/high-noon.mp3",
      }),
    });

    const { unmount } = render(<MarhalaScreen runtime={runtime(audioState)} />);
    expect(screen.getByTestId("marhala-question-audio")).toBeInTheDocument();
    expect(screen.getByTestId("marhala-audio-play-button")).toBeInTheDocument();
    expect(
      screen.getByTestId("marhala-audio-restart-button"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("marhala-tv-image")).toHaveTextContent(
      "صوت أي شخصية هذا؟",
    );
    unmount();

    render(
      <MarhalaPhonePanel
        runtime={runtime(
          { ...audioState, actorTeamId: "team-alpha", isActiveTeam: true },
          ["mode:submit-marhala-answer"],
        )}
      />,
    );
    expect(screen.getByTestId("marhala-question-audio")).toBeInTheDocument();
  });

  it("clears old media when changing to a new text-only question", () => {
    const { rerender } = render(
      <MarhalaScreen
        runtime={runtime(
          questionState({
            questionPrompt: JSON.stringify({ ar: "سؤال صورة" }),
            questionMediaJson: JSON.stringify({
              type: "image",
              url: "https://media.akwaan.com/images/pic.webp",
            }),
          }),
        )}
      />,
    );
    expect(screen.getByTestId("marhala-question-image")).toBeInTheDocument();

    rerender(
      <MarhalaScreen
        runtime={runtime(
          questionState({
            questionPrompt: JSON.stringify({ ar: "سؤال نصي جديد" }),
            questionMediaJson: undefined,
          }),
        )}
      />,
    );
    expect(screen.queryByTestId("marhala-question-image")).toBeNull();
    expect(screen.getByTestId("marhala-tv-question")).toHaveTextContent(
      "سؤال نصي جديد",
    );
  });

  it("preserves zero answer leakage in DOM elements", () => {
    const { container } = render(
      <MarhalaScreen
        runtime={runtime(
          questionState({
            questionPrompt: JSON.stringify({ ar: "من هذه الشخصية؟" }),
            questionMediaJson: JSON.stringify({
              type: "image",
              url: "https://media.akwaan.com/images/asset-123.webp",
              altText: "شخصية مميزة",
            }),
          }),
        )}
      />,
    );
    // Hidden filenames or answers never reach the text content.
    expect(container.textContent).not.toContain("asset-123.webp");
    expect(container.textContent).not.toContain("https://");
  });
});

describe("the frontend never becomes a second source of truth", () => {
  const sources = [
    "src/features/live-game-session/match/marhala.presentation.ts",
    "src/features/live-game-session/match/components/marhala-board.tsx",
    "src/features/live-game-session/components/marhala-screen.tsx",
    "src/features/live-game-session/components/marhala-tv-screen.tsx",
    "src/features/live-game-session/components/marhala-phone-panel.tsx",
    "src/features/live-game-session/components/marhala-phone-screen.tsx",
    "src/features/live-game-session/components/marhala-question-media.tsx",
  ];

  it.each(sources)("resolves no gameplay of its own in %s", (relative) => {
    const source = readFileSync(resolve(process.cwd(), relative), "utf8");
    // A roll, a landing and a tile effect are all the server's. Anything that
    // could invent one here would let the board disagree with the runtime.
    expect(source).not.toContain("Math.random");
    expect(source).not.toContain("crypto.getRandomValues");
  });
});
