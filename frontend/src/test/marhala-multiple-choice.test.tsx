import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MarhalaPhonePanel } from "@/features/live-game-session/components/marhala-phone-panel";
import { MarhalaScreen } from "@/features/live-game-session/components/marhala-screen";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import {
  MARHALA_MODE_KEY,
  readMarhalaView,
} from "@/features/live-game-session/match/marhala.presentation";
import { QuestionReveal } from "@/features/live-game-session/match/components/question-reveal";
import { marhalaRevealAdapter } from "@/features/live-game-session/match/reveal/adapters/marhala";
import { matchErrorMessage } from "@/features/live-game-session/match/errors/match-errors";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * An المرحلة question with four choices.
 *
 * The holder taps a choice, may change it, and the gold button sends the last
 * pick once. A teammate sees the same four buttons, locked. The room screen
 * lists the four labels under the prompt so the room can play along. A question
 * drawn before the switch has no options and keeps its text field.
 */
vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  () => ({
    useLiveSessionClock: () => Date.parse("2026-01-01T00:00:10.000Z"),
  }),
);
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
          snapshotReceivedAtMs: Date.parse("2026-01-01T00:00:10.000Z"),
          connection: "connected",
          gameplayCommand: cmd,
          resync: vi.fn(),
        } as never
      }
    >
      <MobileGameplayShell participantId={me}>
        <MarhalaPhonePanel runtime={runtimeOf(modeState)} />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>,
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
          snapshotReceivedAtMs: Date.parse("2026-01-01T00:00:10.000Z"),
          connection: "connected",
          gameplayCommand: vi.fn(),
          resync: vi.fn(),
        } as never
      }
    >
      <MarhalaScreen runtime={runtimeOf(modeState)} />
    </LiveSessionContext.Provider>,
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
  it("the holder picks, changes the pick, confirms, and sends the last pick once", () => {
    const cmd = renderPhone(choice());
    expect(screen.queryByLabelText("الإجابة")).toBeNull();
    fireEvent.click(screen.getByTestId("marhala-option-opt-a"));
    expect(screen.getByTestId("marhala-option-opt-a")).toHaveAttribute(
      "data-selected",
      "true",
    );
    fireEvent.click(screen.getByTestId("marhala-option-opt-b"));
    expect(screen.getByTestId("marhala-option-opt-a")).toHaveAttribute(
      "data-selected",
      "false",
    );
    expect(screen.getByTestId("marhala-option-opt-b")).toHaveAttribute(
      "data-selected",
      "true",
    );
    // A tap only selects: nothing is sent before the confirm.
    expect(cmd).not.toHaveBeenCalled();
    const confirm = screen.getByTestId("marhala-answer-confirm");
    expect(confirm).toHaveTextContent("ثبّت الإجابة");
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    expect(cmd).toHaveBeenCalledTimes(1);
    expect(cmd).toHaveBeenCalledWith(
      "gameplay-command",
      expect.objectContaining({
        commandType: "submit-marhala-answer",
        payload: { optionId: "opt-b", assignmentSequence: 9 },
      }),
    );
  });

  it("confirm is disabled until a pick", () => {
    const cmd = renderPhone(choice());
    const confirm = screen.getByTestId("marhala-answer-confirm");
    expect(confirm).toBeDisabled();
    fireEvent.click(confirm);
    expect(cmd).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("marhala-option-opt-c"));
    expect(confirm).toBeEnabled();
  });

  it("a long Latin label wraps inside its button", () => {
    renderPhone(choice());
    const option = screen.getByTestId("marhala-option-opt-d");
    expect(option).toHaveClass("whitespace-normal");
    expect(option).not.toHaveClass("truncate");
    // BidiText isolates the Latin run as its own LTR island (the <bdi> job),
    // so the title keeps its order inside the RTL card.
    const island = option.querySelector('bdi, [dir="ltr"]');
    expect(island).not.toBeNull();
    expect(island?.textContent).toBe(LONG_LATIN);
    // Two columns even on a 390 px phone, with room for the label.
    const grid = screen.getByTestId("marhala-options");
    expect(grid).toHaveClass("grid-cols-2");
    expect(grid).not.toHaveClass("grid-cols-1");
    expect(option).toHaveClass("px-3");
  });

  it("a question without options still shows the text field", () => {
    renderPhone(question());
    expect(screen.getByLabelText("الإجابة")).toBeInTheDocument();
    expect(screen.getByTestId("marhala-answer-submit")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-options")).toBeNull();
    expect(screen.queryByTestId("marhala-answer-confirm")).toBeNull();
  });
});

describe("a teammate's phone on a multiple-choice question", () => {
  it("a teammate sees the four choices locked", () => {
    renderPhone(choice({ ...teammate }), "p-2");
    const card = screen.getByTestId("marhala-phone-coaching");
    expect(card).toHaveAttribute("data-watch-only", "true");
    for (const option of OPTIONS) {
      expect(screen.getByTestId(`marhala-option-${option.id}`)).toBeDisabled();
    }
    expect(screen.getByTestId("marhala-answer-confirm")).toBeDisabled();
    expect(screen.queryByLabelText("الإجابة")).toBeNull();
  });
});

describe("the room screen on a multiple-choice question", () => {
  it("the room screen lists the choices", () => {
    renderScreen(choice({ ...teammate }));
    const list = screen.getByTestId("marhala-screen-options");
    for (const option of OPTIONS) {
      expect(list).toHaveTextContent(option.label.ar);
    }
    expect(list.querySelectorAll("li")).toHaveLength(4);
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

describe("the shared reveal after a multiple-choice turn", () => {
  const resolved = (turn: Record<string, unknown>) =>
    marhalaRevealAdapter(
      shared({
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
      {},
    );
  const show = (turn: Record<string, unknown>) => {
    const moment = resolved(turn);
    if (!moment) throw new Error("no reveal moment");
    render(<QuestionReveal moment={moment} teams={TEAMS} size="compact" />);
  };

  it("names a wrong pick, in red, beside the right answer", () => {
    show({
      correct: false,
      resolvedBy: "answer",
      submittedAnswer: "CJ",
      submittedOptionId: "opt-b",
    });
    const line = screen.getByTestId("question-reveal-submitted");
    // «إجابتكم», not «اختياركم»: the same line follows a typed answer too.
    expect(line).toHaveTextContent("إجابتكم");
    expect(line).not.toHaveTextContent("اختياركم");
    expect(line).toHaveTextContent("CJ");
    expect(line).toHaveTextContent("✗");
    expect(line).toHaveClass("bg-brand-coral");
    expect(line.querySelector('[dir="ltr"], bdi')).toHaveTextContent("CJ");
    expect(screen.getByTestId("question-reveal-answer")).toHaveTextContent(
      "تومي فيرسيتي",
    );
  });

  it("says nothing about a pick on a correct turn", () => {
    show({
      correct: true,
      resolvedBy: "answer",
      submittedAnswer: "تومي فيرسيتي",
      submittedOptionId: "opt-a",
      movement: 3,
    });
    expect(screen.queryByTestId("question-reveal-submitted")).toBeNull();
  });

  it("says nothing about a pick when the clock ran out", () => {
    show({
      correct: false,
      resolvedBy: "timeout",
      submittedAnswer: null,
      submittedOptionId: null,
    });
    expect(screen.queryByTestId("question-reveal-submitted")).toBeNull();
  });
});
