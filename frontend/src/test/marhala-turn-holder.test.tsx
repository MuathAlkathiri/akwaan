import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MarhalaPhonePanel } from "@/features/live-game-session/components/marhala-phone-panel";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import {
  MARHALA_MODE_KEY,
  readMarhalaView,
} from "@/features/live-game-session/match/marhala.presentation";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * One phone carries each المرحلة turn.
 *
 * The server says whose it is — the lobby captain, or whoever the rotation
 * reached — and the phone follows: the holder elects, answers and throws the
 * dice, a teammate sees the same screens with nothing to press and whose phone
 * it is, and the other team waits.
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
  "mode:roll-marhala-dice",
];
/** A right answer waiting for «ارموا النرد». */
const rolling = (over: Record<string, unknown> = {}) =>
  shared({
    phase: "rolling",
    selectedDifficulty: "medium",
    deadlineAt: "2026-01-01T00:00:14.000Z",
    pendingTurnJson: JSON.stringify({
      turnNumber: 3,
      teamId: "team-alpha",
      difficulty: "medium",
      correct: true,
      resolvedBy: "answer",
      submittedAnswer: "CJ",
      correctAnswer: "CJ",
      resolvedAt: "2026-01-01T00:00:09.000Z",
    }),
    ...over,
  });
const runtimeOf = (modeState: Record<string, unknown>, actions = ACTIONS) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: MARHALA_MODE_KEY, version: 1, stateSchemaVersion: 1 },
    status: "round-active",
    revision: 4,
    availableActions: actions,
    activeRound: { id: "round-1", sequence: 1, status: "active", modeState },
    modeState,
  }) as unknown as GameplayRuntimeSnapshot;

const renderPhone = (
  modeState: Record<string, unknown>,
  me = "p-1",
  actions = ACTIONS,
) => {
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
          <MarhalaPhonePanel runtime={runtimeOf(modeState, actions)} />
        </MobileGameplayShell>
      </LiveSessionContext.Provider>
    </LiveSessionClockContext.Provider>,
  );
  return cmd;
};

describe("the turn holder's phone", () => {
  it("elects the band and sends its assignment with it", () => {
    const cmd = renderPhone(shared());
    fireEvent.click(screen.getByTestId("marhala-difficulty-easy"));
    expect(cmd).toHaveBeenCalledTimes(1);
    expect(cmd).toHaveBeenCalledWith(
      "gameplay-command",
      expect.objectContaining({
        commandType: "choose-marhala-difficulty",
        payload: { difficulty: "easy", assignmentSequence: 9 },
      }),
    );
    expect(screen.queryByTestId("marhala-phone-decides")).toBeNull();
  });

  it("answers with its assignment too", () => {
    const cmd = renderPhone(question());
    fireEvent.change(screen.getByLabelText("الإجابة"), {
      target: { value: "CJ" },
    });
    fireEvent.click(screen.getByTestId("marhala-answer-submit"));
    expect(cmd).toHaveBeenCalledWith(
      "gameplay-command",
      expect.objectContaining({
        commandType: "submit-marhala-answer",
        payload: { answer: "CJ", assignmentSequence: 9 },
      }),
    );
  });

  it("throws the dice after a right answer, once, with its assignment", () => {
    const cmd = renderPhone(rolling());
    const throwScreen = screen.getByTestId("marhala-phone-throw");
    expect(throwScreen).toHaveTextContent("صح عليكم!");
    expect(throwScreen).toHaveTextContent("يطلع لكم من 2 إلى 4");
    const roll = screen.getByTestId("marhala-roll");
    expect(roll).toHaveTextContent("ارموا النرد");
    fireEvent.click(roll);
    fireEvent.click(roll);
    expect(cmd).toHaveBeenCalledTimes(1);
    expect(cmd).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "roll-marhala-dice",
      payload: { assignmentSequence: 9 },
    });
    expect(screen.getByTestId("marhala-roll")).toBeDisabled();
    expect(screen.queryByTestId("marhala-roll-holder")).toBeNull();
  });

  it("gets no dice button without the server's action", () => {
    const cmd = renderPhone(rolling(), "p-1", [
      "mode:choose-marhala-difficulty",
      "mode:submit-marhala-answer",
    ]);
    expect(screen.getByTestId("marhala-phone-throw")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-roll")).toBeNull();
    expect(cmd).not.toHaveBeenCalled();
  });
});

describe("a teammate's phone", () => {
  it("shows whose phone it is and no live band buttons", () => {
    const cmd = renderPhone(shared({ ...teammate }), "p-2");
    // The same three levels the holder sees, with nothing to press, and a
    // line naming who decides.
    expect(screen.getByTestId("marhala-phone-level")).toBeInTheDocument();
    expect(screen.getByTestId("marhala-phone-decides")).toHaveTextContent(
      "القرار عند سارة",
    );
    for (const band of ["easy", "medium", "hard"]) {
      expect(screen.getByTestId(`marhala-difficulty-${band}`)).toBeDisabled();
    }
    fireEvent.click(screen.getByTestId("marhala-difficulty-easy"));
    expect(cmd).not.toHaveBeenCalled();
  });

  it("shows the holder's question, with nothing to send", () => {
    renderPhone(question({ ...teammate }), "p-2");
    expect(screen.getByTestId("marhala-answer-form")).toBeInTheDocument();
    expect(screen.getByTestId("marhala-phone-prompt")).toHaveTextContent(
      PROMPT,
    );
    expect(screen.getByTestId("marhala-phone-decides")).toHaveTextContent(
      "الدور على سارة",
    );
    expect(screen.queryByLabelText("الإجابة")).toBeNull();
    expect(screen.queryByTestId("marhala-answer-submit")).toBeNull();
    expect(screen.queryByTestId("marhala-voice")).toBeNull();
  });

  it("watches the holder throw, with no dice button of its own", () => {
    const cmd = renderPhone(rolling({ ...teammate }), "p-2");
    expect(screen.getByTestId("marhala-phone-throw")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-roll")).toBeNull();
    expect(screen.getByTestId("marhala-roll-holder")).toHaveTextContent(
      "سارة يرمي النرد",
    );
    expect(cmd).not.toHaveBeenCalled();
  });
});

describe("the other team's phone", () => {
  const otherTeam = {
    actorTeamId: "team-beta",
    isActiveTeam: false,
    isAssignedActor: false,
    ownAssignmentSequence: undefined,
  };

  it("waits, naming whose turn it is and nobody's phone", () => {
    renderPhone(shared(otherTeam));
    const waiting = screen.getByTestId("marhala-phone-waiting");
    expect(waiting).toHaveTextContent("الدور على أسود الشمال");
    expect(screen.getByTestId("marhala-phone-position")).toHaveTextContent(
      "أنتم على 1",
    );
    expect(screen.queryByTestId("marhala-phone-decides")).toBeNull();
    expect(screen.queryByTestId("marhala-difficulty-easy")).toBeNull();
  });

  it("gets no throw screen while the other team rolls", () => {
    renderPhone(rolling(otherTeam));
    expect(screen.getByTestId("marhala-phone-waiting")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-phone-throw")).toBeNull();
    expect(screen.queryByTestId("marhala-roll")).toBeNull();
  });
});

describe("a race started before turns were assigned", () => {
  it("falls back to the team rule when the server says nothing", () => {
    const view = readMarhalaView({
      ...shared(),
      assignedParticipantId: undefined,
      isAssignedActor: undefined,
      ownAssignmentSequence: undefined,
    });
    expect(view.isAssignedActor).toBe(true);
    expect(view.ownAssignmentSequence).toBeUndefined();
    const cmd = renderPhone({
      ...shared(),
      assignedParticipantId: undefined,
      isAssignedActor: undefined,
      ownAssignmentSequence: undefined,
    });
    fireEvent.click(screen.getByTestId("marhala-difficulty-easy"));
    expect(cmd).toHaveBeenCalledWith(
      "gameplay-command",
      expect.objectContaining({ payload: { difficulty: "easy" } }),
    );
  });
});
