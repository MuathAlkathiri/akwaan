import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RyoGameplayPanel } from "@/features/live-game-session/components/ryo-gameplay-panel";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { QuestionRevealLayer } from "@/features/live-game-session/match/components/question-reveal-layer";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  () => ({
    useLiveSessionClock: () => Date.parse("2026-09-05T12:00:00.000Z"),
  }),
);

const ITEM = {
  id: "item-1",
  prompt: { ar: "كم عدد الكواكب في المجموعة الشمسية؟" },
  answerMode: "multiple_choice",
  options: [
    { id: "eight", label: { ar: "ثمانية" } },
    { id: "nine", label: { ar: "تسعة" } },
  ],
};

function runtimeWith({
  role = "answering",
  assigned = true,
  item = ITEM,
  submissions = [],
  outcome,
  phase,
  itemIndex = 0,
}: {
  role?: string;
  assigned?: boolean;
  item?: Record<string, unknown> | null;
  submissions?: Array<{ kind: string }>;
  outcome?: Record<string, unknown>;
  phase?: string;
  itemIndex?: number;
} = {}): GameplayRuntimeSnapshot {
  return {
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: "read-your-opponent", version: 1 },
    status: "round-active",
    revision: 4,
    modeState: { currentItemIndex: itemIndex, ...(phase ? { phase } : {}) },
    availableActions: ["submission:create"],
    activeRound: {
      id: "round-1",
      status: "active",
      modeState: { answeringTeamId: "team-a", opposingTeamId: "team-b" },
      interaction: {
        id: `interaction-${itemIndex + 1}`,
        status: outcome ? "resolved" : "open",
        prompt: item
          ? {
              deadlineAt: "2026-09-05T12:00:25.000Z",
              payload: {
                itemJson: JSON.stringify(item),
                actorRole: role,
                isAssignedActor: assigned,
                answererParticipantId: "p-answerer",
                deciderParticipantId: "p-decider",
              },
            }
          : undefined,
        submissions: submissions.map((submission, index) => ({
          id: `submission-${index}`,
          status: "pending-adjudication",
          payload: { kind: submission.kind },
        })),
        ...(outcome ? { outcome: { payload: outcome } } : {}),
      },
    },
  } as unknown as GameplayRuntimeSnapshot;
}

const context = (gameplayCommand = vi.fn()) =>
  ({
    snapshot: {
      sessionId: "session-1",
      revision: 4,
      serverTimestamp: "2026-09-05T12:00:00.000Z",
      teams: [
        { id: "team-a", name: "ألفا", active: true },
        { id: "team-b", name: "بيتا", active: true },
      ],
      participants: [
        {
          id: "p-answerer",
          displayName: "لاعب ألفا",
          teamId: "team-a",
          role: "player",
        },
        {
          id: "p-decider",
          displayName: "لاعب بيتا",
          teamId: "team-b",
          role: "player",
        },
      ],
      availableActions: [],
    },
    connection: "connected",
    gameplayCommand,
    command: vi.fn(),
  }) as never;

function renderPhone(runtime = runtimeWith(), gameplayCommand = vi.fn()) {
  const view = render(
    <LiveSessionContext.Provider value={context(gameplayCommand)}>
      <MobileGameplayShell participantId="p-answerer">
        <RyoGameplayPanel runtime={runtime} />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>,
  );
  return { ...view, gameplayCommand };
}

describe("اقرأ خصمك phone controller", () => {
  it("draws the phone's own choose screen, without the room's stage", () => {
    renderPhone();
    expect(screen.getByTestId("ryo-phone-controller")).toBeInTheDocument();
    expect(screen.getByTestId("ryo-phone-choose")).toBeInTheDocument();
    expect(screen.getByText(ITEM.prompt.ar)).toBeInTheDocument();
    expect(screen.queryByTestId("teams-stage")).toBeNull();
    expect(screen.queryByTestId("drawn-phone")).toBeNull();
    // The phone's ring, not the shared countdown face.
    expect(screen.getByTestId("ring-timer")).toHaveAttribute(
      "aria-label",
      "باقي 25 ثانية",
    );
  });

  it("submits the projected option id exactly once and exposes a pending state", () => {
    const command = vi.fn();
    renderPhone(runtimeWith(), command);
    const answer = screen.getByRole("button", { name: "ثمانية" });
    fireEvent.click(answer);
    fireEvent.click(answer);
    expect(command).toHaveBeenCalledTimes(1);
    expect(command).toHaveBeenCalledWith("interaction-submit", {
      roundId: "round-1",
      payload: { kind: "answer", mode: "multiple_choice", optionId: "eight" },
    });
    expect(answer).toBeDisabled();
    expect(screen.getByText("جارٍ تثبيت اختيارك…")).toBeInTheDocument();
  });

  it("submits an exact finite closest estimate", () => {
    const command = vi.fn();
    renderPhone(
      runtimeWith({ item: { ...ITEM, answerMode: "closest", options: null } }),
      command,
    );
    fireEvent.change(screen.getByTestId("ryo-phone-number"), {
      target: { value: "8.5" },
    });
    fireEvent.click(screen.getByTestId("ryo-phone-number-submit"));
    expect(command).toHaveBeenCalledWith("interaction-submit", {
      roundId: "round-1",
      payload: { kind: "answer", mode: "closest", value: 8.5 },
    });
  });

  it("preserves a closest draft when only the opponent submission changes", () => {
    const closest = { ...ITEM, answerMode: "closest", options: null };
    const { rerender } = renderPhone(runtimeWith({ item: closest }));
    const input = screen.getByTestId("ryo-phone-number");
    fireEvent.change(input, { target: { value: "8.5" } });
    rerender(
      <LiveSessionContext.Provider value={context()}>
        <MobileGameplayShell participantId="p-answerer">
          <RyoGameplayPanel
            runtime={runtimeWith({
              item: closest,
              submissions: [{ kind: "decision" }],
            })}
          />
        </MobileGameplayShell>
      </LiveSessionContext.Provider>,
    );
    expect(screen.getByTestId("ryo-phone-number")).toHaveValue("8.5");
  });

  it("keeps Trust and Steal equal and submits only the canonical decision", () => {
    const command = vi.fn();
    renderPhone(runtimeWith({ role: "opposing" }), command);
    const controls = screen.getByTestId("ryo-phone-decision-controls");
    const buttons = Array.from(controls.querySelectorAll("button"));
    expect(buttons).toHaveLength(2);
    expect(buttons[0].className).toBe(buttons[1].className);
    fireEvent.click(within(controls).getByText("متأكد منهم"));
    expect(command).toHaveBeenCalledWith("interaction-submit", {
      roundId: "round-1",
      payload: { kind: "decision", decision: "steal" },
    });
    expect(screen.getByText("جارٍ تثبيت اختيارك…")).toBeInTheDocument();
  });

  it("shows teammates the options without buttons and whose turn it is, and spectators none", () => {
    const { rerender } = renderPhone(runtimeWith({ assigned: false }));
    expect(screen.getByTestId("ryo-phone-turn-line")).toHaveTextContent(
      "الدور على لاعب ألفا",
    );
    const preview = screen.getByTestId("ryo-phone-answer-preview");
    expect(preview).toHaveTextContent("ثمانية");
    expect(within(preview).queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryByTestId("ryo-phone-answer-controls")).toBeNull();
    rerender(
      <LiveSessionContext.Provider value={context()}>
        <MobileGameplayShell participantId="p-answerer">
          <RyoGameplayPanel
            runtime={runtimeWith({ role: "spectator", assigned: false })}
          />
        </MobileGameplayShell>
      </LiveSessionContext.Provider>,
    );
    expect(screen.queryByTestId("ryo-phone-answer-controls")).toBeNull();
    expect(screen.queryByTestId("ryo-phone-decision-controls")).toBeNull();
  });

  it("renders only redacted submission presence until the public outcome arrives", () => {
    const { rerender } = renderPhone(
      runtimeWith({ role: "opposing", submissions: [{ kind: "answer" }] }),
    );
    expect(document.body).not.toHaveTextContent("eight");
    expect(document.body).not.toHaveTextContent("steal");
    const resolved = runtimeWith({
      role: "opposing",
      outcome: {
        correct: false,
        decision: "steal",
        failedSteal: true,
        selectedAnswer: "تسعة",
        correctAnswer: "ثمانية",
        readMatchedOutcome: false,
        itemIndex: 0,
        answeringTeamId: "team-a",
        opposingTeamId: "team-b",
      },
    });
    // The item record the server appends when the outcome lands, which is
    // what the staged reveal times its beats and its point from.
    resolved.modeState.resultsJson = JSON.stringify([
      {
        itemIndex: 0,
        selectedAnswer: "تسعة",
        correctAnswer: "ثمانية",
        correct: false,
        decision: "steal",
        answeringTeamId: "team-a",
        opposingTeamId: "team-b",
        scoreEventJson: JSON.stringify({
          teamId: "team-b",
          delta: 1,
          // Four seconds before the mocked clock: every beat has landed.
          createdAt: "2026-09-05T11:59:56.000Z",
        }),
      },
    ]);
    rerender(
      <LiveSessionContext.Provider value={context()}>
        <MobileGameplayShell participantId="p-answerer">
          <RyoGameplayPanel runtime={resolved} />
          <QuestionRevealLayer runtime={resolved} />
        </MobileGameplayShell>
      </LiveSessionContext.Provider>,
    );
    // The shared card does not cover اقرأ خصمك: its phone has its own
    // after-question screen, from this phone's own team's side.
    expect(screen.queryByTestId("question-reveal")).toBeNull();
    const after = screen.getByTestId("ryo-phone-after");
    expect(after).toHaveAttribute("data-delta", "0");
    expect(after).toHaveTextContent("جاوبتوا غلط");
    expect(after).toHaveTextContent("الجواب الصح: ثمانية");
    // Moving the room on is the server's to grant; this phone has no grant.
    expect(screen.queryByTestId("ryo-phone-next")).toBeNull();
    expect(screen.queryByTestId("ryo-phone-decision-controls")).toBeNull();
  });

  it("keeps one controller node across recurring items and reaches completion", () => {
    const { rerender } = renderPhone();
    const controller = screen.getByTestId("ryo-phone-controller");
    rerender(
      <LiveSessionContext.Provider value={context()}>
        <MobileGameplayShell participantId="p-answerer">
          <RyoGameplayPanel runtime={runtimeWith({ itemIndex: 1 })} />
        </MobileGameplayShell>
      </LiveSessionContext.Provider>,
    );
    expect(screen.getByTestId("ryo-phone-controller")).toBe(controller);
    rerender(
      <LiveSessionContext.Provider value={context()}>
        <MobileGameplayShell participantId="p-answerer">
          <RyoGameplayPanel
            runtime={runtimeWith({
              item: null,
              phase: "completed",
              itemIndex: 2,
            })}
          />
        </MobileGameplayShell>
      </LiveSessionContext.Provider>,
    );
    expect(screen.getByTestId("ryo-phone-complete")).toBeInTheDocument();
  });

  it("converges safely after reconnect in active, submitted, decision, and between-item states", () => {
    const { rerender } = renderPhone();
    expect(screen.getByTestId("ryo-phone-answer-controls")).toBeInTheDocument();

    rerender(
      <LiveSessionContext.Provider value={context()}>
        <MobileGameplayShell participantId="p-answerer">
          <RyoGameplayPanel
            runtime={runtimeWith({ submissions: [{ kind: "answer" }] })}
          />
        </MobileGameplayShell>
      </LiveSessionContext.Provider>,
    );
    expect(screen.queryByTestId("ryo-phone-answer-controls")).toBeNull();
    expect(screen.getByTestId("ryo-phone-locked")).toBeInTheDocument();

    rerender(
      <LiveSessionContext.Provider value={context()}>
        <MobileGameplayShell participantId="p-decider">
          <RyoGameplayPanel runtime={runtimeWith({ role: "opposing" })} />
        </MobileGameplayShell>
      </LiveSessionContext.Provider>,
    );
    expect(
      screen.getByTestId("ryo-phone-decision-controls"),
    ).toBeInTheDocument();

    rerender(
      <LiveSessionContext.Provider value={context()}>
        <MobileGameplayShell participantId="p-answerer">
          <RyoGameplayPanel
            runtime={runtimeWith({ item: null, itemIndex: 1 })}
          />
        </MobileGameplayShell>
      </LiveSessionContext.Provider>,
    );
    expect(screen.getByTestId("ryo-phone-between-items")).toBeInTheDocument();
    expect(screen.queryByTestId("ryo-phone-answer-controls")).toBeNull();
    expect(document.body).not.toHaveTextContent("steal");
  });
});

describe("اقرأ خصمك on the phone, with its Scope", () => {
  it("leaves the Scope to the room's screen", () => {
    renderPhone({
      ...runtimeWith(),
      scope: { name: "دوري أبطال أوروبا" },
    } as GameplayRuntimeSnapshot);
    expect(screen.queryByTestId("scope-tab")).toBeNull();
  });
});

describe("اقرأ خصمك phone: count, lock and the way on", () => {
  const resolvedOutcome = {
    correct: true,
    decision: "trust",
    decisionSubmitted: true,
    answerSubmitted: true,
    selectedAnswer: "ثمانية",
    correctAnswer: "ثمانية",
    itemIndex: 0,
    answeringTeamId: "team-a",
    opposingTeamId: "team-b",
    pointsByTeamJson: JSON.stringify({ "team-a": 1, "team-b": -1 }),
  };
  const held = (actions: string[], navigator?: Record<string, unknown>) =>
    ({
      ...runtimeWith({ outcome: resolvedOutcome, phase: "between_items" }),
      availableActions: actions,
      ...(navigator ? { ryoNavigator: navigator } : {}),
    }) as unknown as GameplayRuntimeSnapshot;

  it("hides every control during the count, even with submission allowed", () => {
    const counting = runtimeWith();
    counting.activeRound!.interaction!.prompt!.visibleFrom =
      "2026-09-05T12:00:01.000Z";
    vi.useFakeTimers({ now: Date.parse("2026-09-05T12:00:00.000Z") });
    try {
      renderPhone(counting);
      expect(screen.getByTestId("ryo-phone-count")).toBeInTheDocument();
      // 1.65 s into the count: the third face, «1».
      expect(screen.getByTestId("challenge-count")).toHaveAttribute(
        "data-step",
        "2",
      );
      expect(screen.queryByTestId("ryo-phone-answer-controls")).toBeNull();
      expect(screen.queryByText("ثمانية")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows its own pick once locked, and who is still choosing", () => {
    const command = vi.fn();
    const { rerender } = renderPhone(runtimeWith(), command);
    fireEvent.click(screen.getByRole("button", { name: "ثمانية" }));
    rerender(
      <LiveSessionContext.Provider value={context(command)}>
        <MobileGameplayShell participantId="p-answerer">
          <RyoGameplayPanel
            runtime={runtimeWith({ submissions: [{ kind: "answer" }] })}
          />
        </MobileGameplayShell>
      </LiveSessionContext.Provider>,
    );
    expect(screen.getByTestId("ryo-phone-locked-pick")).toHaveTextContent(
      "ثمانية",
    );
    expect(screen.getByTestId("ryo-phone-locked")).toHaveTextContent(
      "بيتا للحين يقرونكم",
    );
  });

  it("gives only the navigator the button, and tells everyone else who moves the room on", () => {
    const command = vi.fn();
    const { rerender } = renderPhone(
      held(["mode:advance-ryo-item"], {
        teamId: "team-a",
        participantId: "p-answerer",
        isCaptain: true,
      }),
      command,
    );
    const next = screen.getByTestId("ryo-phone-next");
    expect(next).toHaveTextContent("السؤال اللي بعده");
    fireEvent.click(next);
    expect(command).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "advance-ryo-item",
      payload: {},
    });
    expect(screen.getByTestId("ryo-phone-after")).toHaveTextContent(
      "جاوبتوا صح: ثمانية",
    );
    rerender(
      <LiveSessionContext.Provider value={context()}>
        <MobileGameplayShell participantId="p-decider">
          <RyoGameplayPanel
            runtime={held([], {
              teamId: "team-a",
              participantId: "p-answerer",
              isCaptain: true,
            })}
          />
        </MobileGameplayShell>
      </LiveSessionContext.Provider>,
    );
    expect(screen.queryByTestId("ryo-phone-next")).toBeNull();
    expect(screen.getByTestId("ryo-phone-navigator")).toHaveTextContent(
      "الانتقال عند لاعب ألفا للسؤال اللي بعده",
    );
    // The reading team doubted a team that knew it: −1.
    const after = screen.getByTestId("ryo-phone-after");
    expect(after).toHaveAttribute("data-delta", "-1");
    expect(after).toHaveTextContent("طلعوا يعرفونها!");
    expect(after).toHaveTextContent("شكّيتوا في ألفا وجاوبوا صح: ثمانية");
  });
});
