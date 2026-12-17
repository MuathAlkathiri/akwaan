import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

beforeAll(() => {
  window.HTMLMediaElement.prototype.load = vi.fn();
  window.HTMLMediaElement.prototype.play = vi
    .fn()
    .mockImplementation(() => Promise.resolve());
  window.HTMLMediaElement.prototype.pause = vi.fn();
});

const mocks = vi.hoisted(() => ({
  gameplay: undefined as unknown,
  gameplayCommand: vi.fn(),
  connection: "connected" as string,
  nowMs: Date.parse("2026-01-01T00:00:10.000Z"),
  reducedMotion: false,
}));

vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  () => ({ useLiveSessionClock: () => mocks.nowMs }),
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
    snapshotReceivedAtMs: mocks.nowMs,
    gameplayCommand: mocks.gameplayCommand,
    connection: mocks.connection,
  }),
}));

import { RESOLUTION_REVEAL_MS } from "@/features/live-game-session/match/resolution-pacing";
import { MarhalaScreen } from "@/features/live-game-session/components/marhala-screen";
import { MarhalaPhonePanel } from "@/features/live-game-session/components/marhala-phone-panel";
import { MatchGameplayRenderer } from "@/features/live-game-session/match/match-stage-router";
import {
  MARHALA_MODE_KEY,
  marhalaBandValues,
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

/** Which tile a team's token is currently drawn on, straight from the DOM. */
const tokenTile = (teamId: string): number | undefined => {
  const token = screen.queryByTestId(`marhala-token-${teamId}`);
  const position = token?.getAttribute("data-token-position");
  return position ? Number(position) : undefined;
};

beforeEach(() => {
  mocks.gameplay = undefined;
  mocks.gameplayCommand.mockReset();
  mocks.connection = "connected";
  mocks.nowMs = Date.parse("2026-01-01T00:00:10.000Z");
  window.matchMedia = ((query: string) => ({
    matches: mocks.reducedMotion && query.includes("reduced-motion"),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as never;
  mocks.reducedMotion = false;
});

describe("routing a live المرحلة runtime", () => {
  it("gives the shared screen the board rather than the unsupported notice", () => {
    mocks.gameplay = runtime(sharedState());
    render(<MatchGameplayRenderer actor="shared-screen" />);
    expect(screen.getByTestId("marhala-screen")).toBeInTheDocument();
    expect(screen.getByTestId("marhala-board")).toBeInTheDocument();
    expect(screen.queryByTestId("runtime-renderer-missing")).toBeNull();
  });

  it("gives a phone the input surface, not the board", () => {
    mocks.gameplay = runtime(
      { ...sharedState(), actorTeamId: "team-alpha", isActiveTeam: true },
      ["mode:choose-marhala-difficulty"],
    );
    render(<MatchGameplayRenderer actor="participant" />);
    expect(screen.getByTestId("marhala-phone")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-board")).toBeNull();
  });

  it("routes by the runtime's key, never by the World it is played in", () => {
    // The same key from any World reaches the same screen; an unknown key still
    // says so rather than being mapped onto Marhala.
    mocks.gameplay = runtime(sharedState());
    const { rerender } = render(<MatchGameplayRenderer actor="controller" />);
    expect(screen.getByTestId("marhala-screen")).toBeInTheDocument();

    mocks.gameplay = {
      ...(runtime(sharedState()) as unknown as Record<string, unknown>),
      mode: { key: "not-a-mechanic", version: 1, stateSchemaVersion: 1 },
    };
    rerender(<MatchGameplayRenderer actor="controller" />);
    expect(screen.getByTestId("runtime-renderer-missing")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-screen")).toBeNull();
  });
});

describe("the shared screen during the decision", () => {
  const renderScreen = (state = sharedState()) =>
    render(<MarhalaScreen runtime={runtime(state)} />);

  it("shows the board, both positions and whose turn it is", () => {
    renderScreen();
    expect(screen.getByTestId("marhala-board")).toBeInTheDocument();
    expect(screen.getByTestId("marhala-token-team-alpha")).toHaveAttribute(
      "data-token-position",
      "5",
    );
    expect(screen.getByTestId("marhala-token-team-beta")).toHaveAttribute(
      "data-token-position",
      "1",
    );
    expect(screen.getByTestId("marhala-standing-team-alpha")).toHaveAttribute(
      "data-standing-active",
      "true",
    );
    expect(screen.getByTestId("marhala-turn-chip")).toHaveTextContent("دور");
  });

  it("tells the three bands apart by risk, never by where they could land", () => {
    renderScreen();
    // The Product decision: the room weighs risk against reward, and finds out
    // where it actually landed only after the question is answered.
    expect(
      document.querySelector("[data-testid^='marhala-landing-']"),
    ).toBeNull();
    expect(screen.getByTestId("marhala-band-easy-risk")).toHaveAttribute(
      "data-band-risk",
      "steady",
    );
    expect(screen.getByTestId("marhala-band-medium-risk")).toHaveAttribute(
      "data-band-risk",
      "balanced",
    );
    expect(screen.getByTestId("marhala-band-hard-risk")).toHaveAttribute(
      "data-band-risk",
      "bold",
    );
    // All three are still offered, and still named by the movement they buy.
    for (const band of ["easy", "medium", "hard"]) {
      expect(screen.getByTestId(`marhala-band-${band}`)).toBeInTheDocument();
    }
    expect(screen.getByTestId("marhala-band-hard")).toHaveTextContent("4 – 6");
  });

  it("ranks risk from the server's ranges, not from the band's name", () => {
    // A rebalance that makes سهل the furthest-reaching band must re-rank the
    // room's reading of the choice rather than leave a stale caption behind.
    renderScreen(
      sharedState({
        movementRangesJson: JSON.stringify({
          easy: { min: 5, max: 9 },
          medium: { min: 2, max: 4 },
          hard: { min: 1, max: 2 },
        }),
      }),
    );
    expect(screen.getByTestId("marhala-band-easy-risk")).toHaveAttribute(
      "data-band-risk",
      "bold",
    );
    expect(screen.getByTestId("marhala-band-hard-risk")).toHaveAttribute(
      "data-band-risk",
      "steady",
    );
  });

  it("shows a band the server has run out of as spent, not as an option", () => {
    renderScreen(
      sharedState({
        availableDifficultiesJson: JSON.stringify(["easy", "medium"]),
      }),
    );
    expect(screen.getByTestId("marhala-band-hard")).toHaveAttribute(
      "data-band-available",
      "false",
    );
    expect(screen.getByTestId("marhala-band-hard-spent")).toHaveTextContent(
      "لا أسئلة جديدة",
    );
    // And it is not dressed up as selectable by showing its destinations.
    expect(
      within(screen.getByTestId("marhala-band-hard")).queryByTestId(
        "marhala-landing-9",
      ),
    ).toBeNull();
  });

  it("does not invent availability the server withheld", () => {
    renderScreen(
      sharedState({ availableDifficultiesJson: JSON.stringify([]) }),
    );
    for (const band of ["easy", "medium", "hard"]) {
      expect(screen.getByTestId(`marhala-band-${band}`)).toHaveAttribute(
        "data-band-available",
        "false",
      );
    }
  });

  it("shows no question before a band is committed", () => {
    renderScreen();
    expect(screen.queryByTestId("marhala-question")).toBeNull();
    expect(screen.getByTestId("marhala-decision")).toBeInTheDocument();
  });
});

describe("the shared screen with a question open", () => {
  it("keeps the board and adds the prompt beside it", () => {
    render(<MarhalaScreen runtime={runtime(questionState())} />);
    expect(screen.getByTestId("marhala-board")).toBeInTheDocument();
    expect(screen.getByTestId("marhala-question")).toHaveTextContent(
      "ما اسم هذه اللعبة؟",
    );
    // The decision is over; its comparison is gone rather than lingering.
    expect(screen.queryByTestId("marhala-decision")).toBeNull();
  });

  it("names the chosen band and its movement range", () => {
    render(<MarhalaScreen runtime={runtime(questionState())} />);
    const chip = screen.getByTestId("marhala-selected-band");
    expect(chip).toHaveTextContent("متوسط");
    expect(chip).toHaveTextContent("2 – 4");
  });

  it("never paints the tiles that band could still reach", () => {
    render(<MarhalaScreen runtime={runtime(questionState())} />);
    // The server still sends `possibleLandingsJson`; the screen simply stops
    // spending it, so the room keeps the uncertainty until the answer lands.
    expect(document.querySelector("[data-tile-highlighted]")).toBeNull();
    expect(screen.getByTestId("marhala-screen")).not.toHaveTextContent(
      "الإجابة الصحيحة تنقلهم",
    );
  });

  it("counts down from the server's own deadline", () => {
    render(<MarhalaScreen runtime={runtime(questionState())} />);
    // 30 seconds between the snapshot's server timestamp and the deadline.
    expect(screen.getByTestId("challenge-countdown")).toHaveTextContent("30");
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
    expect(screen.getByTestId("marhala-pending")).toHaveTextContent(
      "نجهّز السؤال…",
    );
    // The board and the committed choice stay; no question is fabricated.
    expect(screen.getByTestId("marhala-board")).toBeInTheDocument();
    expect(screen.getByTestId("marhala-pending")).toHaveTextContent("صعب");
    expect(screen.queryByTestId("marhala-question")).toBeNull();
  });
});

/**
 * Step past the answer beat every resolved turn now leads with.
 *
 * المرحلة reveals what the answer was before it moves anything, so the movement
 * assertions below start one beat later than they used to. The beat itself is
 * asserted in `marhala-answer-reveal.test.tsx`.
 */
const pastAnswerReveal = () =>
  act(() => void vi.advanceTimersByTime(RESOLUTION_REVEAL_MS));

describe("a resolved turn on the shared screen", () => {
  const turn = (overrides: Record<string, unknown> = {}) => ({
    turnNumber: 3,
    teamId: "team-alpha",
    difficulty: "medium",
    correct: true,
    resolvedBy: "answer",
    movement: 3,
    baseLanding: 8,
    tile: "normal",
    finalLanding: 8,
    ...overrides,
  });

  it("shows no movement for a wrong answer", () => {
    render(
      <MarhalaScreen
        runtime={runtime(
          sharedState({
            lastTurnJson: JSON.stringify(
              turn({
                correct: false,
                movement: undefined,
                baseLanding: undefined,
                tile: undefined,
                finalLanding: undefined,
              }),
            ),
          }),
        )}
      />,
    );
    const line = screen.getByTestId("marhala-last-turn");
    expect(line).toHaveAttribute("data-turn-outcome", "wrong");
    expect(line).toHaveTextContent("بقوا مكانهم");
    expect(screen.queryByTestId("marhala-movement-reveal")).toBeNull();
    // The token is exactly where the projection says, with no punishment move.
    expect(screen.getByTestId("marhala-token-team-alpha")).toHaveAttribute(
      "data-token-position",
      "5",
    );
  });

  it("shows no movement for a timeout, and says the clock ran out", () => {
    render(
      <MarhalaScreen
        runtime={runtime(
          sharedState({
            lastTurnJson: JSON.stringify(
              turn({
                correct: false,
                resolvedBy: "timeout",
                movement: undefined,
                baseLanding: undefined,
                tile: undefined,
                finalLanding: undefined,
              }),
            ),
          }),
        )}
      />,
    );
    const line = screen.getByTestId("marhala-last-turn");
    expect(line).toHaveAttribute("data-turn-outcome", "timeout");
    expect(line).toHaveTextContent("خلص وقت");
  });

  it("reports a correct turn with the server's roll and final tile", () => {
    render(
      <MarhalaScreen
        runtime={runtime(
          sharedState({
            positionsJson: JSON.stringify({
              "team-alpha": 8,
              "team-beta": 1,
            }),
            lastTurnJson: JSON.stringify(turn()),
          }),
        )}
      />,
    );
    const line = screen.getByTestId("marhala-last-turn");
    expect(line).toHaveAttribute("data-turn-outcome", "correct");
    expect(line).toHaveTextContent("3");
    expect(line).toHaveTextContent("8");
  });

  it("adopts the authoritative position on a reconnect instead of replaying", () => {
    // A fresh mount has no idea where the token was, so it shows where the server
    // says it is. Nothing is animated from an invented starting tile.
    render(
      <MarhalaScreen
        runtime={runtime(
          sharedState({
            positionsJson: JSON.stringify({ "team-alpha": 13, "team-beta": 1 }),
            lastTurnJson: JSON.stringify(
              turn({
                movement: 3,
                baseLanding: 8,
                tile: "boost",
                finalLanding: 13,
              }),
            ),
          }),
        )}
      />,
    );
    expect(screen.getByTestId("marhala-token-team-alpha")).toHaveAttribute(
      "data-token-position",
      "13",
    );
    expect(screen.queryByTestId("marhala-movement-reveal")).toBeNull();
  });

  it("replays a turn it watched, tile by tile, then the boost", () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(
        <MarhalaScreen runtime={runtime(questionState())} />,
      );
      // The token is on 5 and the room has been watching it there.
      expect(tokenTile("team-alpha")).toBe(5);

      rerender(
        <MarhalaScreen
          runtime={runtime(
            sharedState({
              positionsJson: JSON.stringify({
                "team-alpha": 13,
                "team-beta": 1,
              }),
              lastTurnJson: JSON.stringify(
                turn({
                  movement: 3,
                  baseLanding: 8,
                  tile: "boost",
                  finalLanding: 13,
                }),
              ),
            }),
          )}
        />,
      );
      pastAnswerReveal();

      // The roll is revealed first, with the token still where it was.
      expect(screen.getByTestId("marhala-movement-reveal")).toHaveAttribute(
        "data-movement",
        "3",
      );
      expect(tokenTile("team-alpha")).toBe(5);

      // Sampled rather than timed: the assertion is the *path*, not the pace.
      const path: number[] = [5];
      let announcedOn: number | undefined;
      for (let sample = 0; sample < 24; sample += 1) {
        act(() => void vi.advanceTimersByTime(200));
        const tile = tokenTile("team-alpha");
        if (tile !== undefined && tile !== path[path.length - 1]) {
          path.push(tile);
        }
        if (
          announcedOn === undefined &&
          screen.queryByTestId("marhala-effect-boost")
        ) {
          announcedOn = tile;
        }
      }

      // Walked 6 → 7 → 8, and only then the boost's destination. Never a jump
      // straight to 13 just because the server had already committed it.
      expect(path).toEqual([5, 6, 7, 8, 13]);
      // And the room heard "قفزة" while the token still stood on the tile that
      // fired it, which is what makes the jump legible.
      expect(announcedOn).toBe(8);
      expect(tokenTile("team-alpha")).toBe(13);
    } finally {
      vi.useRealTimers();
    }
  });

  it("replays a trap the same way: base landing first, then the fall back", () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(
        <MarhalaScreen
          runtime={runtime(
            questionState({
              positionsJson: JSON.stringify({
                "team-alpha": 6,
                "team-beta": 1,
              }),
            }),
          )}
        />,
      );
      expect(tokenTile("team-alpha")).toBe(6);

      rerender(
        <MarhalaScreen
          runtime={runtime(
            sharedState({
              positionsJson: JSON.stringify({
                "team-alpha": 7,
                "team-beta": 1,
              }),
              lastTurnJson: JSON.stringify(
                turn({
                  movement: 3,
                  baseLanding: 9,
                  tile: "trap",
                  finalLanding: 7,
                }),
              ),
            }),
          )}
        />,
      );
      pastAnswerReveal();

      const path: number[] = [6];
      let announcedOn: number | undefined;
      for (let sample = 0; sample < 24; sample += 1) {
        act(() => void vi.advanceTimersByTime(200));
        const tile = tokenTile("team-alpha");
        if (tile !== undefined && tile !== path[path.length - 1]) {
          path.push(tile);
        }
        if (
          announcedOn === undefined &&
          screen.queryByTestId("marhala-effect-trap")
        ) {
          announcedOn = tile;
        }
      }
      // Forward to the tile the roll bought, and only then dragged back — the
      // hazard is a consequence the room watches happen, not a smaller roll.
      expect(path).toEqual([6, 7, 8, 9, 7]);
      expect(announcedOn).toBe(9);
    } finally {
      vi.useRealTimers();
    }
  });

  it("dispatches nothing while replaying, so no turn depends on a timer", () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(
        <MarhalaScreen runtime={runtime(questionState())} />,
      );
      rerender(
        <MarhalaScreen
          runtime={runtime(
            sharedState({
              positionsJson: JSON.stringify({
                "team-alpha": 13,
                "team-beta": 1,
              }),
              lastTurnJson: JSON.stringify(
                turn({
                  movement: 3,
                  baseLanding: 8,
                  tile: "boost",
                  finalLanding: 13,
                }),
              ),
            }),
          )}
        />,
      );
      pastAnswerReveal();
      // Drained frame by frame, the way the screen actually advances.
      for (let sample = 0; sample < 24; sample += 1) {
        act(() => void vi.advanceTimersByTime(200));
      }

      // Turn advancement, scoring, the next question and the tile resolution all
      // happened server-side before this screen ever saw the turn. A finished
      // animation must therefore command nothing at all.
      expect(mocks.gameplayCommand).not.toHaveBeenCalled();
      expect(tokenTile("team-alpha")).toBe(13);
    } finally {
      vi.useRealTimers();
    }
  });

  it("presents the outcome in one step under reduced motion", () => {
    vi.useFakeTimers();
    mocks.reducedMotion = true;
    window.matchMedia = ((query: string) => ({
      matches: query.includes("reduced-motion"),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as never;
    const { rerender } = render(
      <MarhalaScreen runtime={runtime(questionState())} />,
    );
    rerender(
      <MarhalaScreen
        runtime={runtime(
          sharedState({
            positionsJson: JSON.stringify({ "team-alpha": 13, "team-beta": 1 }),
            lastTurnJson: JSON.stringify(
              turn({
                movement: 3,
                baseLanding: 8,
                tile: "boost",
                finalLanding: 13,
              }),
            ),
          }),
        )}
      />,
    );
    pastAnswerReveal();
    // No walk: the token is on its final tile from the first paint, while the
    // centre holds the authoritative movement briefly instead of reeling.
    expect(screen.getByTestId("marhala-token-team-alpha")).toHaveAttribute(
      "data-token-position",
      "13",
    );
    expect(screen.getByTestId("marhala-movement-roll")).toHaveAttribute(
      "data-roll-settled",
      "true",
    );
    // Then the standing record, readable for the rest of the turn.
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(screen.getByTestId("marhala-last-turn")).toHaveTextContent("قفزة");
    vi.useRealTimers();
  });
});

describe("the race ending on the shared screen", () => {
  it("names the winning team", () => {
    render(
      <MarhalaScreen
        runtime={runtime(
          sharedState({
            phase: "completed",
            positionsJson: JSON.stringify({ "team-alpha": 16, "team-beta": 9 }),
            resultJson: JSON.stringify({
              winnerTeamId: "team-alpha",
              endedBy: "finish",
              positions: { "team-alpha": 16, "team-beta": 9 },
              turnsPlayed: 7,
            }),
          }),
        )}
      />,
    );
    expect(screen.getByTestId("marhala-finished")).toHaveTextContent("ألفا");
  });

  it("says the questions ran out, without a loser and without a reward", () => {
    render(
      <MarhalaScreen
        runtime={runtime(
          sharedState({
            phase: "completed",
            resultJson: JSON.stringify({
              winnerTeamId: null,
              endedBy: "content-exhausted",
              positions: { "team-alpha": 5, "team-beta": 1 },
              turnsPlayed: 4,
            }),
          }),
        )}
      />,
    );
    const panel = screen.getByTestId("marhala-exhausted");
    expect(panel).toHaveTextContent("خلصت الأسئلة الجديدة لهالتحدي");
    expect(panel).toHaveTextContent("ما انحسبت نقطة");
    expect(screen.queryByTestId("marhala-finished")).toBeNull();
  });

  it("never prints a raw technical label", () => {
    render(
      <MarhalaScreen
        runtime={runtime(
          sharedState({
            phase: "completed",
            resultJson: JSON.stringify({
              winnerTeamId: null,
              endedBy: "content-exhausted",
              positions: {},
              turnsPlayed: 2,
            }),
          }),
        )}
      />,
    );
    const text = screen.getByTestId("marhala-screen").textContent ?? "";
    for (const leak of [
      "winnerTeamId",
      "endedBy",
      "content-exhausted",
      "challenge.win",
      "MATCH_CONTENT_EXHAUSTED_FOR_ACCOUNT",
      "marhalaDifficulty",
      "question-pending",
    ]) {
      expect(text).not.toContain(leak);
    }
  });
});

describe("the active team's phone", () => {
  const activeState = (overrides: Record<string, unknown> = {}) => ({
    ...sharedState(overrides),
    actorTeamId: "team-alpha",
    isActiveTeam: true,
  });

  it("offers the three bands with their ranges and destinations", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(activeState(), ["mode:choose-marhala-difficulty"])}
      />,
    );
    expect(screen.getByTestId("marhala-band-choices")).toBeInTheDocument();
    expect(screen.getByTestId("marhala-choose-easy")).toHaveTextContent("1 – 2");
    expect(screen.getByTestId("marhala-choose-medium")).toHaveTextContent(
      "2 – 4",
    );
    expect(screen.getByTestId("marhala-choose-hard")).toHaveTextContent("4 – 6");
    // The phone is an input surface: no board on it.
    expect(screen.queryByTestId("marhala-board")).toBeNull();
  });

  it("sends the chosen band through the existing command client", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(activeState(), ["mode:choose-marhala-difficulty"])}
      />,
    );
    fireEvent.click(screen.getByTestId("marhala-choose-hard"));
    fireEvent.click(screen.getByTestId("marhala-confirm-difficulty"));
    expect(mocks.gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "choose-marhala-difficulty",
      payload: { difficulty: "hard" },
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
    const hard = screen.getByTestId("marhala-choose-hard");
    expect(hard).toBeDisabled();
    expect(hard).toHaveTextContent("لا أسئلة جديدة");
    hard.click();
    expect(mocks.gameplayCommand).not.toHaveBeenCalled();
  });

  it("takes the answer through the shared match input, and sends no answers back down", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(
          { ...questionState(), actorTeamId: "team-alpha", isActiveTeam: true },
          ["mode:submit-marhala-answer"],
        )}
      />,
    );
    const form = screen.getByTestId("marhala-answer-form");
    expect(form).toHaveTextContent("ما اسم هذه اللعبة؟");
    expect(screen.getByLabelText("الإجابة")).toBeInTheDocument();
    // The projection carries a prompt and never accepted answers; there is
    // nothing on this phone that could leak one.
    expect(form.textContent).not.toContain("acceptedAnswers");
  });

  it("cannot choose a second band while the draw is pending", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(
          {
            ...activeState({
              phase: "question-pending",
              selectedDifficulty: "hard",
            }),
          },
          ["mode:choose-marhala-difficulty"],
        )}
      />,
    );
    expect(screen.getByTestId("marhala-phone-pending")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-band-choices")).toBeNull();
    expect(screen.queryByTestId("marhala-choose-hard")).toBeNull();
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
    render(
      <MarhalaPhonePanel
        runtime={runtime(contaminated, ["mode:submit-marhala-answer"])}
      />,
    );
    const text = screen.getByTestId("marhala-phone").textContent ?? "";
    expect(text).toContain("ما اسم هذه اللعبة؟");
    expect(text).not.toContain("جي تي إي");
    expect(text).not.toContain("GTA");
    expect(text).not.toContain("acceptedAnswers");
  });

  it("prints no raw technical label on a phone either", () => {
    render(
      <MarhalaPhonePanel
        runtime={runtime(
          {
            ...sharedState({
              phase: "question-pending",
              selectedDifficulty: "hard",
              availableDifficultiesJson: JSON.stringify(["easy"]),
            }),
            actorTeamId: "team-alpha",
            isActiveTeam: true,
          },
          ["mode:choose-marhala-difficulty"],
        )}
      />,
    );
    const text = screen.getByTestId("marhala-phone").textContent ?? "";
    for (const leak of [
      "question-pending",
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
});

describe("the opposing team's phone", () => {
  const opposingState = (overrides: Record<string, unknown> = {}) => ({
    ...sharedState(overrides),
    actorTeamId: "team-beta",
    isActiveTeam: false,
  });

  it("waits during the other team's decision", () => {
    render(<MarhalaPhonePanel runtime={runtime(opposingState(), [])} />);
    expect(screen.getByTestId("marhala-phone-waiting")).toHaveTextContent(
      "عيونكم على التلفزيون",
    );
    expect(screen.queryByTestId("marhala-band-choices")).toBeNull();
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
    expect(screen.queryByTestId("marhala-choose-easy")).toBeNull();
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
      "عيونكم على التلفزيون",
    );
  });

  it("adopts the action set of whatever state it reconnects into", () => {
    const { rerender } = render(
      <MarhalaPhonePanel runtime={runtime(opposingState(), [])} />,
    );
    expect(screen.queryByTestId("marhala-band-choices")).toBeNull();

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
    expect(screen.getByTestId("marhala-band-choices")).toBeInTheDocument();
  });
});

describe("multimodal question presentation (image, audio, text)", () => {
  it("renders pure text question without image or audio container", () => {
    const textState = questionState({
      questionPrompt: JSON.stringify({
        ar: "ما اسم بطل لعبة GTA San Andreas؟",
      }),
    });

    render(<MarhalaScreen runtime={runtime(textState)} />);

    expect(screen.getByTestId("marhala-question")).toHaveTextContent(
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

    expect(screen.getByTestId("marhala-question-image")).toBeInTheDocument();
    const img = screen.getByRole("img");
    expect(img).toHaveAttribute(
      "src",
      "https://media.akwaan.com/images/tracer.webp",
    );
    expect(img).toHaveAttribute("alt", "صورة ترايسر");
    expect(screen.getByTestId("marhala-question")).toHaveTextContent(
      "من هذه الشخصية؟",
    );

    unmount();

    // Also renders on phone panel
    render(
      <MarhalaPhonePanel
        runtime={runtime(
          { ...imageState, actorTeamId: "team-alpha", isActiveTeam: true },
          ["mode:submit-marhala-answer"],
        )}
      />,
    );
    expect(screen.getByTestId("marhala-question-image")).toBeInTheDocument();
    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      "https://media.akwaan.com/images/tracer.webp",
    );
  });

  it("handles image error gracefully without crashing", () => {
    const brokenImageState = questionState({
      questionPrompt: JSON.stringify({ ar: "من هذه الشخصية؟" }),
      questionMediaJson: JSON.stringify({
        type: "image",
        url: "https://media.akwaan.com/images/broken.webp",
      }),
    });

    render(<MarhalaScreen runtime={runtime(brokenImageState)} />);

    const img = screen.getByRole("img");
    act(() => {
      img.dispatchEvent(new Event("error"));
    });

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
    expect(screen.getByTestId("marhala-question")).toHaveTextContent(
      "صوت أي شخصية هذا؟",
    );

    unmount();

    // Also renders on phone panel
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
    const imageState = questionState({
      questionPrompt: JSON.stringify({ ar: "سؤال صورة" }),
      questionMediaJson: JSON.stringify({
        type: "image",
        url: "https://media.akwaan.com/images/pic.webp",
      }),
    });

    const { rerender } = render(
      <MarhalaScreen runtime={runtime(imageState)} />,
    );
    expect(screen.getByTestId("marhala-question-image")).toBeInTheDocument();

    const nextTextState = questionState({
      questionPrompt: JSON.stringify({ ar: "سؤال نصي جديد" }),
      questionMediaJson: undefined,
    });

    rerender(<MarhalaScreen runtime={runtime(nextTextState)} />);
    expect(screen.queryByTestId("marhala-question-image")).toBeNull();
    expect(screen.getByTestId("marhala-question")).toHaveTextContent(
      "سؤال نصي جديد",
    );
  });

  it("preserves zero answer leakage in DOM elements", () => {
    const imageState = questionState({
      questionPrompt: JSON.stringify({ ar: "من هذه الشخصية؟" }),
      questionMediaJson: JSON.stringify({
        type: "image",
        url: "https://media.akwaan.com/images/asset-123.webp",
        altText: "شخصية مميزة",
      }),
    });

    const { container } = render(
      <MarhalaScreen runtime={runtime(imageState)} />,
    );

    // Ensure hidden filenames or answers are never in text content
    expect(container.textContent).not.toContain("asset-123.webp");
    expect(container.textContent).not.toContain("https://");
  });
});

describe("the movement beat over the board", () => {
  const renderScreen = (state = sharedState()) =>
    render(<MarhalaScreen runtime={runtime(state)} />);
  const turn = (overrides: Record<string, unknown> = {}) => ({
    turnNumber: 3,
    teamId: "team-alpha",
    difficulty: "medium",
    correct: true,
    resolvedBy: "answer",
    ...overrides,
  });

  it("stays out of the way when nothing is moving", () => {
    // A calm board is sixteen readable squares. Whose turn it is already sits in
    // the screen header, so an overlay repeating it would cover four squares for
    // nothing — it appears only for the movement beat.
    renderScreen();
    expect(screen.queryByTestId("marhala-board-centre")).toBeNull();
    expect(screen.getByTestId("marhala-screen")).toHaveTextContent("ألفا");
  });

  it("settles the roll on the server's movement, never a value of its own", () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(
        <MarhalaScreen runtime={runtime(questionState())} />,
      );
      rerender(
        <MarhalaScreen
          runtime={runtime(
            sharedState({
              positionsJson: JSON.stringify({
                "team-alpha": 13,
                "team-beta": 1,
              }),
              lastTurnJson: JSON.stringify(
                turn({
                  movement: 3,
                  baseLanding: 8,
                  tile: "boost",
                  finalLanding: 13,
                }),
              ),
            }),
          )}
        />,
      );
      pastAnswerReveal();
      const roll = () => screen.getByTestId("marhala-movement-roll");
      // Reel through the beat, then hold on the committed number.
      act(() => void vi.advanceTimersByTime(820));
      expect(roll()).toHaveAttribute("data-roll-settled", "true");
      expect(roll()).toHaveAttribute("data-roll-value", "3");
      const centre = screen.getByTestId("marhala-board-centre");
      expect(centre).toHaveTextContent("طلع لهم 3");
    } finally {
      vi.useRealTimers();
    }
  });

  it("converges on the authoritative position when a snapshot outruns the replay", () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(
        <MarhalaScreen runtime={runtime(questionState())} />,
      );
      rerender(
        <MarhalaScreen
          runtime={runtime(
            sharedState({
              positionsJson: JSON.stringify({
                "team-alpha": 13,
                "team-beta": 1,
              }),
              lastTurnJson: JSON.stringify(
                turn({
                  movement: 3,
                  baseLanding: 8,
                  tile: "boost",
                  finalLanding: 13,
                }),
              ),
            }),
          )}
        />,
      );
      pastAnswerReveal();
      // A newer snapshot lands mid-replay: the next turn has already begun.
      rerender(
        <MarhalaScreen
          runtime={runtime(
            sharedState({
              turnNumber: 4,
              activeTeamId: "team-beta",
              positionsJson: JSON.stringify({
                "team-alpha": 13,
                "team-beta": 6,
              }),
            }),
          )}
        />,
      );
      act(() => void vi.advanceTimersByTime(4000));
      // Server truth wins; no animation holds a token behind.
      expect(tokenTile("team-alpha")).toBe(13);
      expect(tokenTile("team-beta")).toBe(6);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("the frontend never becomes a second source of truth", () => {
  const sources = [
    "src/features/live-game-session/match/marhala.presentation.ts",
    "src/features/live-game-session/match/components/marhala-board.tsx",
    "src/features/live-game-session/components/marhala-screen.tsx",
    "src/features/live-game-session/components/marhala-phone-panel.tsx",
    "src/features/live-game-session/hooks/use-marhala-turn-replay.ts",
    "src/features/live-game-session/match/components/marhala-movement-roll.tsx",
  ];

  it.each(sources)("resolves no gameplay of its own in %s", (relative) => {
    const source = readFileSync(resolve(process.cwd(), relative), "utf8");
    // A roll, a landing and a tile effect are all the server's. Anything that
    // could invent one here would let the board disagree with the runtime.
    expect(source).not.toContain("Math.random");
    expect(source).not.toContain("crypto.getRandomValues");
  });
});

describe("the movement roll only reels what the band can produce", () => {
  const RANGES = {
    easy: { min: 1, max: 2 },
    medium: { min: 2, max: 4 },
    hard: { min: 4, max: 6 },
  } as const;

  /**
   * Every value the reel put on screen across the whole beat, in order.
   *
   * Sampled rather than timed: the assertion is *which numbers were shown*, not
   * the pace they were shown at.
   */
  const reelValues = (
    band: keyof typeof RANGES,
    movement: number,
    reduced = false,
  ): { seen: number[]; final: string | null; settledAt: number | null } => {
    mocks.reducedMotion = reduced;
    window.matchMedia = ((query: string) => ({
      matches: reduced && query.includes("reduce"),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as never;
    vi.useFakeTimers();
    try {
      const { rerender } = render(
        <MarhalaScreen
          runtime={runtime(
            sharedState({
              phase: "question",
              selectedDifficulty: band,
              positionsJson: JSON.stringify({
                "team-alpha": 1,
                "team-beta": 1,
              }),
            }),
          )}
        />,
      );
      rerender(
        <MarhalaScreen
          runtime={runtime(
            sharedState({
              positionsJson: JSON.stringify({
                "team-alpha": 1 + movement,
                "team-beta": 1,
              }),
              lastTurnJson: JSON.stringify({
                turnNumber: 3,
                teamId: "team-alpha",
                difficulty: band,
                correct: true,
                resolvedBy: "answer",
                movement,
                baseLanding: 1 + movement,
                tile: "normal",
                finalLanding: 1 + movement,
              }),
            }),
          )}
        />,
      );
      pastAnswerReveal();
      const seen: number[] = [];
      let settledAt: number | null = null;
      for (let elapsed = 0; elapsed <= 820; elapsed += 30) {
        const node = screen.queryByTestId("marhala-movement-roll");
        const value = node?.getAttribute("data-roll-value");
        if (value) seen.push(Number(value));
        if (
          settledAt === null &&
          node?.getAttribute("data-roll-settled") === "true"
        ) {
          settledAt = elapsed;
        }
        act(() => void vi.advanceTimersByTime(30));
      }
      const node = screen.queryByTestId("marhala-movement-roll");
      return {
        seen,
        final: node?.getAttribute("data-roll-value") ?? null,
        settledAt,
      };
    } finally {
      vi.useRealTimers();
      mocks.reducedMotion = false;
    }
  };

  it.each([["easy", 2] as const, ["medium", 3] as const, ["hard", 5] as const])(
    "reels only %s's own values",
    (band, movement) => {
      const { seen, final } = reelValues(band, movement);
      const allowed = marhalaBandValues(RANGES[band]);
      expect(seen.length).toBeGreaterThan(1);
      // Not one frame offered a number this band cannot produce — no 1–6 die.
      for (const value of seen) {
        expect(allowed).toContain(value);
      }
      // And it ends on exactly what the server committed.
      expect(final).toBe(String(movement));
    },
  );

  it("never shows a value from another band", () => {
    // سهل can only ever produce 1 or 2. A d6 reel would show 5 or 6 here.
    const { seen } = reelValues("easy", 2);
    expect(seen).not.toContain(4);
    expect(seen).not.toContain(5);
    expect(seen).not.toContain(6);
    expect(seen).not.toContain(3);
  });

  it("actually reels rather than holding one number", () => {
    const { seen } = reelValues("hard", 5);
    expect(new Set(seen).size).toBeGreaterThan(1);
  });

  it("settles within the reveal beat, then holds the authoritative value", () => {
    const { settledAt, final } = reelValues("medium", 4);
    expect(settledAt).not.toBeNull();
    expect(settledAt!).toBeLessThanOrEqual(820);
    expect(final).toBe("4");
  });

  it("skips the reel under reduced motion and presents the result at once", () => {
    const { seen, settledAt } = reelValues("hard", 6, true);
    // One value, the server's, settled from the very first frame — no cycling
    // and nothing that could ever show a number the band cannot produce.
    expect(seen.length).toBeGreaterThan(0);
    expect(new Set(seen)).toEqual(new Set([6]));
    expect(settledAt).toBe(0);
  });

  it("hands the pawn replay the authoritative landing, not the reel's value", () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(
        <MarhalaScreen
          runtime={runtime(
            sharedState({
              phase: "question",
              selectedDifficulty: "hard",
              positionsJson: JSON.stringify({
                "team-alpha": 1,
                "team-beta": 1,
              }),
            }),
          )}
        />,
      );
      rerender(
        <MarhalaScreen
          runtime={runtime(
            sharedState({
              positionsJson: JSON.stringify({
                "team-alpha": 2,
                "team-beta": 1,
              }),
              lastTurnJson: JSON.stringify({
                turnNumber: 3,
                teamId: "team-alpha",
                difficulty: "hard",
                correct: true,
                resolvedBy: "answer",
                movement: 5,
                baseLanding: 6,
                tile: "trap",
                finalLanding: 2,
              }),
            }),
          )}
        />,
      );
      pastAnswerReveal();
      // The token does not move while the roll is still reeling.
      expect(tokenTile("team-alpha")).toBe(1);
      const path: number[] = [1];
      for (let sample = 0; sample < 40; sample += 1) {
        act(() => void vi.advanceTimersByTime(200));
        const tile = tokenTile("team-alpha");
        if (tile !== undefined && tile !== path[path.length - 1]) {
          path.push(tile);
        }
      }
      // Walked 2→6 on the server's roll of 5, then the trap's own destination.
      expect(path).toEqual([1, 2, 3, 4, 5, 6, 2]);
    } finally {
      vi.useRealTimers();
    }
  });
});
