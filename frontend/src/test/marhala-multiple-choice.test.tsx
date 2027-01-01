import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MarhalaPhonePanel } from "@/features/live-game-session/components/marhala-phone-panel";
import { MarhalaScreen } from "@/features/live-game-session/components/marhala-screen";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import {
  MARHALA_MODE_KEY,
  readMarhalaView,
} from "@/features/live-game-session/match/marhala.presentation";
import { matchErrorMessage } from "@/features/live-game-session/match/errors/match-errors";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * An المرحلة question with four choices.
 *
 * The holder's tap on a choice sends it at once, and only once. A teammate
 * sees the same four buttons, locked. The room screen lists the four labels
 * across the top so the room can play along, and on a miss marks the right one
 * and the wrong pick. A question drawn before the switch has no options and
 * keeps its text field.
 */
const NOW_MS = Date.parse("2026-01-01T00:00:10.000Z");
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

const TEAMS = [
  { id: "team-alpha", name: "أسود الشمال", active: true },
  { id: "team-beta", name: "صقور الرياض", active: true },
];
const PROMPT = "ما اسم بطل لعبة GTA San Andreas؟";

const shared = (over: Record<string, unknown> = {}) => ({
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
  actorTeamId: "team-alpha",
  isActiveTeam: true,
  assignedParticipantId: "p-1",
  isAssignedActor: true,
  ownAssignmentSequence: 9,
  ...over,
});
const question = (over: Record<string, unknown> = {}) =>
  shared({
    phase: "question",
    selectedDifficulty: "medium",
    deadlineAt: "2026-01-01T00:00:27.000Z",
    questionPrompt: JSON.stringify({ ar: PROMPT }),
    ...over,
  });
/** A teammate's view of the same turn: the server says it is not theirs. */
const teammate = { isAssignedActor: false, ownAssignmentSequence: undefined };

const ACTIONS = [
  "mode:choose-marhala-difficulty",
  "mode:submit-marhala-answer",
];
const runtimeOf = (modeState: Record<string, unknown>) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: MARHALA_MODE_KEY, version: 1, stateSchemaVersion: 1 },
    status: "round-active",
    revision: 4,
    availableActions: ACTIONS,
    activeRound: { id: "round-1", sequence: 1, status: "active", modeState },
    modeState,
  }) as unknown as GameplayRuntimeSnapshot;

const renderPhone = (modeState: Record<string, unknown>, me = "p-1") => {
  const cmd = vi.fn();
  render(
    <LiveSessionClockContext.Provider value={NOW_MS}>
      <LiveSessionContext.Provider
        value={
          {
            snapshot: {
              sessionId: "session-1",
              revision: 4,
              serverTimestamp: "2026-01-01T00:00:10.000Z",
              teams: TEAMS,
              participants: [
                {
                  id: "p-1",
                  displayName: "سارة",
                  teamId: "team-alpha",
                  role: "team-player",
                },
                {
                  id: "p-2",
                  displayName: "خالد",
                  teamId: "team-alpha",
                  role: "team-player",
                },
              ],
              availableActions: [],
            },
            snapshotReceivedAtMs: NOW_MS,
            connection: "connected",
            gameplayCommand: cmd,
            resync: vi.fn(),
          } as never
        }
      >
        <MobileGameplayShell participantId={me}>
          <MarhalaPhonePanel runtime={runtimeOf(modeState)} />
        </MobileGameplayShell>
      </LiveSessionContext.Provider>
    </LiveSessionClockContext.Provider>,
  );
  return cmd;
};

const LONG_LATIN = "Grand Theft Auto: San Andreas Definitive Edition";
const OPTIONS = [
  { id: "opt-a", label: { ar: "تومي فيرسيتي" } },
  { id: "opt-b", label: { ar: "CJ" } },
  { id: "opt-c", label: { ar: "نيكو بيليك" } },
  { id: "opt-d", label: { ar: LONG_LATIN } },
];
const choice = (over: Record<string, unknown> = {}) =>
  question({ questionOptionsJson: JSON.stringify(OPTIONS), ...over });

const renderScreen = (modeState: Record<string, unknown>) =>
  render(
    <LiveSessionClockContext.Provider value={NOW_MS}>
      <LiveSessionContext.Provider
        value={
          {
            snapshot: {
              sessionId: "session-1",
              revision: 4,
              serverTimestamp: "2026-01-01T00:00:10.000Z",
              teams: TEAMS,
              participants: [],
              availableActions: [],
            },
            snapshotReceivedAtMs: NOW_MS,
            connection: "connected",
            gameplayCommand: vi.fn(),
            resync: vi.fn(),
          } as never
        }
      >
        <MarhalaScreen runtime={runtimeOf(modeState)} />
      </LiveSessionContext.Provider>
    </LiveSessionClockContext.Provider>,
  );

describe("reading the options off the projection", () => {
  it("flattens each label to its Arabic text", () => {
    expect(readMarhalaView(choice()).questionOptions).toEqual([
      { id: "opt-a", label: "تومي فيرسيتي" },
      { id: "opt-b", label: "CJ" },
      { id: "opt-c", label: "نيكو بيليك" },
      { id: "opt-d", label: LONG_LATIN },
    ]);
  });

  it("gives nothing for bad JSON or a malformed entry", () => {
    expect(
      readMarhalaView(question({ questionOptionsJson: "{oops" }))
        .questionOptions,
    ).toBeUndefined();
    expect(
      readMarhalaView(
        question({
          questionOptionsJson: JSON.stringify([{ id: 4, label: { ar: "x" } }]),
        }),
      ).questionOptions,
    ).toBeUndefined();
    expect(
      readMarhalaView(
        question({
          questionOptionsJson: JSON.stringify([{ id: "a", label: { ar: 1 } }]),
        }),
      ).questionOptions,
    ).toBeUndefined();
    expect(readMarhalaView(question()).questionOptions).toBeUndefined();
  });
});

describe("the holder's phone on a multiple-choice question", () => {
  it("a tap sends the choice at once, and only once", () => {
    const cmd = renderPhone(choice());
    expect(screen.queryByLabelText("الإجابة")).toBeNull();
    expect(screen.queryByTestId("marhala-answer-submit")).toBeNull();
    const first = screen.getByTestId("marhala-option-opt-b");
    const second = screen.getByTestId("marhala-option-opt-a");
    fireEvent.click(first);
    // A second tap while the first is on its way sends nothing: the choices
    // give way to the sent state, and a stale button is inert.
    fireEvent.click(first);
    fireEvent.click(second);
    expect(cmd).toHaveBeenCalledTimes(1);
    expect(cmd).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "submit-marhala-answer",
      payload: { optionId: "opt-b", assignmentSequence: 9 },
    });
    expect(screen.getByTestId("marhala-phone-submitted")).toHaveTextContent(
      "وصلت إجابتكم",
    );
    expect(screen.queryByTestId("marhala-option-opt-a")).toBeNull();
  });

  it("a long Latin label stays inside its button", () => {
    renderPhone(choice());
    const option = screen.getByTestId("marhala-option-opt-d");
    expect(option).not.toHaveClass("truncate");
    // BidiText isolates the Latin run as its own LTR island (the <bdi> job),
    // so the title keeps its order inside the RTL card.
    const island = option.querySelector('bdi, [dir="ltr"]');
    expect(island).not.toBeNull();
    expect(island?.textContent).toBe(LONG_LATIN);
    // Too long for half the width: the four become a list.
    expect(screen.getByTestId("marhala-options")).toHaveAttribute(
      "data-columns",
      "1",
    );
    expect(screen.getByTestId("marhala-options")).toHaveTextContent("د");
  });

  it("a question without options still shows the text field", () => {
    renderPhone(question());
    expect(screen.getByLabelText("الإجابة")).toBeInTheDocument();
    expect(screen.getByTestId("marhala-answer-submit")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-options")).toBeNull();
  });
});

describe("a teammate's phone on a multiple-choice question", () => {
  it("a teammate sees the four choices locked", () => {
    const cmd = renderPhone(choice({ ...teammate }), "p-2");
    expect(screen.getByTestId("marhala-phone-decides")).toHaveTextContent(
      "الدور على سارة",
    );
    for (const option of OPTIONS) {
      expect(screen.getByTestId(`marhala-option-${option.id}`)).toBeDisabled();
    }
    fireEvent.click(screen.getByTestId("marhala-option-opt-b"));
    expect(cmd).not.toHaveBeenCalled();
    expect(screen.queryByLabelText("الإجابة")).toBeNull();
  });
});

describe("the other team's phone on a multiple-choice question", () => {
  it("never receives the choices", () => {
    renderPhone(
      choice({
        actorTeamId: "team-beta",
        isActiveTeam: false,
        isAssignedActor: false,
        ownAssignmentSequence: undefined,
      }),
    );
    expect(screen.getByTestId("marhala-phone-waiting")).toBeInTheDocument();
    for (const option of OPTIONS) {
      expect(screen.queryByTestId(`marhala-option-${option.id}`)).toBeNull();
      expect(document.body.textContent).not.toContain(option.label.ar);
    }
  });
});

describe("the room screen on a multiple-choice question", () => {
  it("the room screen lists the choices", () => {
    renderScreen(choice({ ...teammate }));
    expect(screen.getByTestId("marhala-tv-question")).toBeInTheDocument();
    const list = screen.getByTestId("marhala-options");
    for (const option of OPTIONS) {
      expect(list).toHaveTextContent(option.label.ar);
    }
    expect(list.querySelectorAll("li")).toHaveLength(4);
    // Nothing is marked before the turn resolves.
    for (const item of list.querySelectorAll("li")) {
      expect(item).toHaveAttribute("data-state", "plain");
    }
  });
});

describe("the multiple-choice refusals", () => {
  it.each(["MARHALA_OPTION_UNKNOWN", "MARHALA_ANSWER_SHAPE_INVALID"])(
    "say something specific for %s",
    (code) => {
      expect(matchErrorMessage(code)).toBeTruthy();
    },
  );

  it("an unknown choice asks for a refresh, not a re-pick: the phone stays locked", () => {
    const message = matchErrorMessage("MARHALA_OPTION_UNKNOWN");
    expect(message).toContain("حدّثوا الشاشة");
    expect(message).not.toContain("اختاروا مرة ثانية");
  });
});

describe("the room screen after a multiple-choice turn", () => {
  /** A turn by team-alpha that resolved one second ago, on the server clock. */
  const resolved = (turn: Record<string, unknown>) =>
    renderScreen(
      shared({
        ...teammate,
        activeTeamId: "team-beta",
        revealQuestionJson: JSON.stringify({
          prompt: { ar: PROMPT },
          options: OPTIONS,
        }),
        lastTurnJson: JSON.stringify({
          turnNumber: 3,
          teamId: "team-alpha",
          difficulty: "medium",
          resolvedAt: "2026-01-01T00:00:09.000Z",
          correctAnswer: "تومي فيرسيتي",
          correctOptionId: "opt-a",
          ...turn,
        }),
      }),
    );
  const stateOf = (id: string) =>
    screen.getByTestId(`marhala-option-${id}`).getAttribute("data-state");

  it("marks a wrong pick beside the right answer", () => {
    resolved({
      correct: false,
      resolvedBy: "answer",
      submittedAnswer: "CJ",
      submittedOptionId: "opt-b",
    });
    expect(screen.getByTestId("marhala-tv-wrong")).toHaveTextContent(PROMPT);
    expect(stateOf("opt-a")).toBe("right");
    expect(stateOf("opt-b")).toBe("wrong");
    expect(stateOf("opt-c")).toBe("plain");
    expect(screen.getByTestId("marhala-tv-wrong")).toHaveTextContent(
      "غلطوا، ما يتحركون",
    );
  });

  it("shows no choices on a correct turn, only the move", () => {
    resolved({
      correct: true,
      resolvedBy: "answer",
      submittedAnswer: "تومي فيرسيتي",
      submittedOptionId: "opt-a",
      movement: 3,
      fromPosition: 5,
      baseLanding: 8,
      tile: "normal",
      finalLanding: 8,
    });
    expect(screen.getByTestId("marhala-tv-move")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-options")).toBeNull();
  });

  it("invents no pick when the clock ran out", () => {
    resolved({
      correct: false,
      resolvedBy: "timeout",
      submittedAnswer: null,
      submittedOptionId: null,
    });
    expect(stateOf("opt-a")).toBe("right");
    expect(
      screen
        .getByTestId("marhala-options")
        .querySelector('[data-state="wrong"]'),
    ).toBeNull();
    expect(screen.getByTestId("marhala-tv-wrong")).toHaveTextContent(
      "خلص وقتهم، ما يتحركون",
    );
  });
});
