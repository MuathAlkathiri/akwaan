import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  gameplayCommand: vi.fn(),
  connection: "connected" as string,
  nowMs: Date.parse("2026-01-01T00:00:10.000Z"),
}));

vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  () => ({
    useLiveSessionClock: () => mocks.nowMs,
  }),
);

vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    snapshot: {
      serverTimestamp: "2026-01-01T00:00:10.000Z",
      teams: [
        { id: "team-alpha", name: "ألفا" },
        { id: "team-beta", name: "بيتا" },
      ],
      participants: [
        { id: "p-a1", displayName: "محمد", teamId: "team-alpha" },
        { id: "p-b1", displayName: "خالد", teamId: "team-beta" },
      ],
    },
    snapshotReceivedAtMs: mocks.nowMs,
    gameplayCommand: mocks.gameplayCommand,
    connection: mocks.connection,
  }),
}));

import { ComboGameplayPanel } from "@/features/live-game-session/components/combo-gameplay-panel";
import { readComboView } from "@/features/live-game-session/match/combo.presentation";

const DEADLINE = "2026-01-01T00:00:40.000Z";

/**
 * The shared half of the projection — what `projectRuntimeState` publishes with
 * no actor, i.e. exactly what the room's screen receives.
 */
const sharedState = (overrides: Record<string, unknown> = {}) => ({
  phase: "question",
  runIndex: 0,
  questionIndex: 1,
  questionNumber: 2,
  questionsPerRun: 4,
  activeTeamId: "team-alpha",
  assignedParticipantId: "p-a1",
  unbankedPoints: 2,
  forcedQuestion: false,
  teamIdsJson: JSON.stringify(["team-alpha", "team-beta"]),
  runResultsJson: JSON.stringify([]),
  chargesJson: JSON.stringify({
    "team-alpha": "available",
    "team-beta": "available",
  }),
  deadlineAt: DEADLINE,
  questionPrompt: JSON.stringify({ ar: "من فاز بكأس العالم 2018؟" }),
  questionStage: 2,
  ...overrides,
});

const ALL_ACTIONS = [
  "mode:submit-combo-answer",
  "mode:cash-out-combo",
  "mode:continue-combo",
  "mode:arm-combo-break",
  "mode:advance-combo-run",
];

const runtime = (
  modeState: Record<string, unknown>,
  actions = ALL_ACTIONS,
  extra: Record<string, unknown> = {},
) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: "combo", version: 1 },
    status: "in-round",
    revision: 3,
    availableActions: actions,
    activeRound: { id: "round-1", status: "active" },
    modeState,
    ...extra,
  }) as never;

const resolved = (correct: boolean) =>
  JSON.stringify({
    questionIndex: 1,
    teamId: "team-alpha",
    submittedAnswer: correct ? "فرنسا" : "كرواتيا",
    correctAnswer: "فرنسا",
    correct,
    resolvedBy: "answer",
    earned: correct ? 1 : 0,
    // Long past: the answer beat is over.
    resolvedAt: "2025-12-31T23:00:00.000Z",
  });

beforeEach(() => {
  mocks.gameplayCommand.mockReset();
  mocks.connection = "connected";
});

describe("الكومبو — the room's screen while a question is open", () => {
  it("shows the question, the ladder, what is at stake and who answers — and no control", () => {
    render(<ComboGameplayPanel runtime={runtime(sharedState())} />);

    expect(screen.getByTestId("combo-stage")).toHaveAttribute(
      "data-moment",
      "question",
    );
    expect(screen.getByTestId("combo-prompt")).toHaveTextContent(
      "من فاز بكأس العالم 2018؟",
    );
    expect(screen.getByTestId("combo-streak-points")).toHaveTextContent("2");
    expect(screen.getByTestId("combo-streak")).toHaveTextContent("على المحك");
    expect(screen.getByTestId("combo-ladder")).toHaveAttribute(
      "data-cleared",
      "1",
    );
    expect(screen.getByText("الدور على محمد")).toBeInTheDocument();
    // The runtime lists the actions, but the room's screen is nobody's phone.
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("says the other team still holds its trick", () => {
    render(<ComboGameplayPanel runtime={runtime(sharedState())} />);
    expect(screen.getByText("معهم توريطة وحدة")).toBeInTheDocument();
  });

  it("drops the trick line once it is publicly spent", () => {
    render(
      <ComboGameplayPanel
        runtime={runtime(
          sharedState({
            chargesJson: JSON.stringify({
              "team-alpha": "available",
              "team-beta": "spent",
            }),
          }),
        )}
      />,
    );
    expect(screen.queryByText("معهم توريطة وحدة")).toBeNull();
    expect(screen.getByText("يتفرجون")).toBeInTheDocument();
  });

  it("never shows the old «used it» line, and never reads the runtime's own armed key", () => {
    render(
      <ComboGameplayPanel
        runtime={runtime(
          sharedState({ armedBreakByTeamId: "team-beta" } as never),
        )}
      />,
    );
    expect(document.body.textContent).not.toContain("الخصم استخدم");
    expect(document.body.textContent).not.toContain("ورّطوهم");
    expect(screen.getByText("معهم توريطة وحدة")).toBeInTheDocument();
  });

  it("draws the question's picture when it has one", () => {
    render(
      <ComboGameplayPanel
        runtime={runtime(
          sharedState({
            questionMediaJson: JSON.stringify({
              type: "image",
              url: "https://cdn.example/stadium.jpg",
              altText: "صورة ملعب",
            }),
          }),
        )}
      />,
    );
    expect(screen.getByTestId("combo-picture")).toHaveAttribute(
      "src",
      "https://cdn.example/stadium.jpg",
    );
  });
});

describe("الكومبو — after a right answer", () => {
  it("asks «نوقف ولا نكمّل؟» with the answer and who decides", () => {
    render(
      <ComboGameplayPanel
        runtime={runtime(
          sharedState({
            phase: "decision",
            unbankedPoints: 2,
            lastQuestionRevealJson: resolved(true),
          }),
        )}
      />,
    );
    expect(screen.getByTestId("combo-stage")).toHaveAttribute(
      "data-moment",
      "decide",
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent(
      "نوقف ولا نكمّل؟",
    );
    expect(screen.getByTestId("play-subtitle")).toHaveTextContent("فرنسا");
    expect(screen.getByText("القرار عند محمد")).toBeInTheDocument();
    expect(screen.getByTestId("combo-streak")).toHaveTextContent(
      "يا تثبت، يا تروح",
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("names who played «ورّطوهم» once it is revealed, and the forced step", () => {
    render(
      <ComboGameplayPanel
        runtime={runtime(
          sharedState({
            phase: "break-reveal",
            unbankedPoints: 2,
            comboBreakRevealedByTeamId: "team-beta",
            lastQuestionRevealJson: resolved(true),
          }),
        )}
      />,
    );
    expect(screen.getByText("تورّطوا!")).toBeInTheDocument();
    expect(screen.getByTestId("combo-stamp")).toHaveTextContent(
      "بيتا ورّطوهم!",
    );
    expect(screen.getByTestId("combo-step-forced")).toHaveTextContent(
      "إجباري",
    );
    expect(screen.getByTestId("combo-streak")).toHaveTextContent(
      "كلها على المحك",
    );
  });

  it("keeps the forced step on the ladder through the forced question", () => {
    render(
      <ComboGameplayPanel
        runtime={runtime(
          sharedState({
            questionNumber: 3,
            forcedQuestion: true,
            comboBreakRevealedByTeamId: "team-beta",
          }),
        )}
      />,
    );
    expect(screen.getByTestId("combo-step-forced")).toBeInTheDocument();
  });
});

describe("الكومبو — the hand-over", () => {
  const handOver = (run: Record<string, unknown>) =>
    sharedState({
      phase: "run-complete",
      runIndex: 1,
      questionNumber: 1,
      activeTeamId: "team-beta",
      unbankedPoints: 0,
      deadlineAt: DEADLINE,
      runResultsJson: JSON.stringify([
        {
          teamId: "team-alpha",
          runIndex: 0,
          endedAt: "2026-01-01T00:00:05.000Z",
          ...run,
        },
      ]),
    });
  const NAVIGATOR = {
    navigator: { teamId: "team-beta", participantId: "p-b1", isCaptain: true },
  };

  it("shows the kept points and who starts the next run", () => {
    render(
      <ComboGameplayPanel
        runtime={runtime(
          handOver({
            bankedPoints: 3,
            questionsAnswered: 3,
            endedBy: "cash-out",
            brokenByTeamId: null,
          }),
          [],
          NAVIGATOR,
        )}
      />,
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent("ثبّتوا 3 نقاط!");
    expect(screen.getByTestId("combo-streak")).toHaveTextContent("مضمونة");
    expect(screen.getByTestId("navigator-cta")).toHaveTextContent(
      "الجولة الثانية",
    );
    expect(screen.getByTestId("navigator-cta")).toHaveTextContent(
      "البداية عند خالد",
    );
    // Not this screen's to press: the pill is drawn still.
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows a fallen run as «طاح الكومبو!»", () => {
    render(
      <ComboGameplayPanel
        runtime={runtime(
          handOver({
            bankedPoints: 0,
            questionsAnswered: 3,
            endedBy: "combo-break",
            brokenByTeamId: null,
          }),
          [],
          NAVIGATOR,
        )}
      />,
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent("طاح الكومبو!");
    expect(screen.getByTestId("combo-stamp")).toHaveTextContent(
      "راح الرصيد كله!",
    );
  });

  it("lets the room's screen press the hand-over only when the server allows it", () => {
    render(
      <ComboGameplayPanel
        runtime={runtime(
          handOver({
            bankedPoints: 2,
            questionsAnswered: 2,
            endedBy: "cash-out",
            brokenByTeamId: null,
          }),
          ["mode:advance-combo-run"],
          NAVIGATOR,
        )}
      />,
    );
    fireEvent.click(screen.getByTestId("navigator-next"));
    fireEvent.click(screen.getByTestId("navigator-next"));
    expect(mocks.gameplayCommand).toHaveBeenCalledTimes(1);
    expect(mocks.gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "advance-combo-run",
      payload: {},
    });
  });
});

describe("readComboView", () => {
  it("reads the picture, the count and the trick's holder, and nothing else", () => {
    const view = readComboView(
      sharedState({
        questionMediaJson: JSON.stringify({
          type: "image",
          url: "/m.jpg",
          path: "secret/path",
        }),
        visibleFrom: "2026-01-01T00:00:12.000Z",
        breakHolderParticipantId: "p-b1",
        isBreakHolder: true,
      }),
    );
    expect(view.media).toEqual({ type: "image", url: "/m.jpg" });
    expect(view.visibleFrom).toBe("2026-01-01T00:00:12.000Z");
    expect(view.breakHolderParticipantId).toBe("p-b1");
    expect(view.isBreakHolder).toBe(true);
  });

  it("ignores anything but a picture", () => {
    const view = readComboView(
      sharedState({
        questionMediaJson: JSON.stringify({ type: "audio", url: "/a.mp3" }),
      }),
    );
    expect(view.media).toBeUndefined();
  });
});
