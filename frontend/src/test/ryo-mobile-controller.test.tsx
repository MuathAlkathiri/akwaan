import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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
  own,
  confront,
  actions = ["submission:create"],
  revision = 4,
}: {
  role?: string;
  assigned?: boolean;
  item?: Record<string, unknown> | null;
  submissions?: Array<{ kind: string }>;
  outcome?: Record<string, unknown>;
  phase?: string;
  itemIndex?: number;
  own?: GameplayRuntimeSnapshot["ryoOwnChoice"];
  /** The reader's word, 5 seconds before the server ends the confrontation. */
  confront?: "steal" | "trust";
  actions?: string[];
  revision?: number;
} = {}): GameplayRuntimeSnapshot {
  return {
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: "read-your-opponent", version: 1 },
    status: "round-active",
    revision,
    ...(own ? { ryoOwnChoice: own } : {}),
    modeState: {
      currentItemIndex: itemIndex,
      ...(phase ? { phase } : {}),
      ...(confront
        ? {
            phase: "confronting",
            confrontationRead: confront,
            confrontationReadChanged: false,
            confrontationEndsAt: "2026-09-05T12:00:05.000Z",
          }
        : {}),
    },
    availableActions: actions,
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

const context = (gameplayCommand = vi.fn(), ryoChoice?: unknown) =>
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
    ...(ryoChoice ? { ryoChoice } : {}),
    command: vi.fn(),
  }) as never;

function renderPhone(
  runtime = runtimeWith(),
  gameplayCommand = vi.fn(),
  { as = "p-answerer", ryoChoice }: { as?: string; ryoChoice?: unknown } = {},
) {
  const tree = (next: GameplayRuntimeSnapshot) => (
    <LiveSessionContext.Provider value={context(gameplayCommand, ryoChoice)}>
      <MobileGameplayShell participantId={as}>
        <RyoGameplayPanel runtime={next} />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>
  );
  const view = render(tree(runtime));
  return {
    ...view,
    gameplayCommand,
    show: (next: GameplayRuntimeSnapshot) => view.rerender(tree(next)),
  };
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

  it("sends the answer and the secret together, once, and only after a pick", () => {
    const command = vi.fn();
    renderPhone(runtimeWith(), command);
    const know = screen.getByRole("button", { name: /أعرفها/ });
    expect(know).toBeDisabled();
    expect(screen.getByRole("button", { name: /بهبد/ })).toBeDisabled();
    expect(screen.getByText("اختار جوابك أول")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "تسعة" }));
    // A pick is not a send, and it may still change.
    fireEvent.click(screen.getByRole("button", { name: "ثمانية" }));
    expect(command).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "ثمانية" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("سرك ما ينكشف إلا في النهاية")).toBeInTheDocument();

    fireEvent.click(know);
    fireEvent.click(know);
    expect(command).toHaveBeenCalledTimes(1);
    expect(command).toHaveBeenCalledWith("interaction-submit", {
      roundId: "round-1",
      payload: {
        kind: "answer",
        mode: "multiple_choice",
        optionId: "eight",
        secret: "know",
      },
    });
    expect(screen.getByText("جارٍ تثبيت اختيارك…")).toBeInTheDocument();
  });

  it("keeps an unsent pick on the server, quietly, and the last one wins", async () => {
    const command = vi.fn();
    let release: (() => void) | undefined;
    const ryoChoice = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            release = () => resolve({ ok: true });
          }),
      )
      .mockResolvedValue({ ok: true });
    renderPhone(runtimeWith(), command, { ryoChoice });
    fireEvent.click(screen.getByRole("button", { name: "تسعة" }));
    fireEvent.click(screen.getByRole("button", { name: "ثمانية" }));
    expect(ryoChoice).toHaveBeenCalledTimes(1);
    await act(async () => release?.());
    await waitFor(() => expect(ryoChoice).toHaveBeenCalledTimes(2));
    expect(ryoChoice).toHaveBeenLastCalledWith({
      itemIndex: 0,
      optionId: "eight",
    });
    expect(command).not.toHaveBeenCalled();
  });

  it("picks up where it was after a reload", () => {
    renderPhone(
      runtimeWith({
        own: { role: "answering", optionId: "nine", answerSent: false },
      }),
    );
    expect(screen.getByRole("button", { name: "تسعة" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: /بهبد/ })).toBeEnabled();
  });

  it("forgets its own pick once the turn went to someone else and came back", () => {
    const ryoChoice = vi.fn().mockResolvedValue({ ok: true });
    const { show } = renderPhone(runtimeWith(), vi.fn(), { ryoChoice });
    fireEvent.click(screen.getByRole("button", { name: "تسعة" }));
    ryoChoice.mockClear();
    show(runtimeWith({ assigned: false }));
    // The replacement picked «ثمانية» meanwhile.
    show(
      runtimeWith({
        own: { role: "answering", optionId: "eight", answerSent: false },
      }),
    );
    expect(screen.getByRole("button", { name: "ثمانية" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(ryoChoice).not.toHaveBeenCalled();
  });

  it("stops claiming a pick the server would not keep", async () => {
    const ryoChoice = vi
      .fn()
      .mockResolvedValue({ ok: false, code: "RYO_CHOICE_UNAVAILABLE" });
    renderPhone(runtimeWith(), vi.fn(), { ryoChoice });
    fireEvent.click(screen.getByRole("button", { name: "تسعة" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "تسعة" })).toHaveAttribute(
        "aria-pressed",
        "false",
      ),
    );
    expect(ryoChoice).toHaveBeenCalledTimes(1);
  });

  it("asks the reader about the person, and sends the first read once", () => {
    const command = vi.fn();
    renderPhone(runtimeWith({ role: "opposing" }), command, {
      as: "p-decider",
    });
    const page = screen.getByTestId("ryo-phone-read");
    expect(page).toHaveTextContent("جواب لاعب ألفا");
    expect(page).toHaveTextContent("بيطلع صح؟");
    expect(page).toHaveTextContent("لو جوابهم صح، النقطة لكم");
    const controls = screen.getByTestId("ryo-phone-decision-controls");
    const [yes, no] = Array.from(controls.querySelectorAll("button"));
    expect(yes!.className).toBe(no!.className);
    expect(yes).toHaveTextContent("إيه");
    expect(no).toHaveTextContent("لا");
    fireEvent.click(yes!);
    fireEvent.click(yes!);
    expect(command).toHaveBeenCalledTimes(1);
    expect(command).toHaveBeenCalledWith("interaction-submit", {
      roundId: "round-1",
      payload: { kind: "decision", decision: "steal" },
    });
    expect(yes).toHaveAttribute("aria-pressed", "true");
    expect(page).toHaveTextContent("تقدر تغيّر لين ينتهي الوقت");
  });

  it("changes the read without telling the room, once the first is in", async () => {
    const command = vi.fn();
    const ryoChoice = vi.fn().mockResolvedValue({ ok: true });
    renderPhone(
      runtimeWith({
        role: "opposing",
        submissions: [{ kind: "decision" }],
        own: { role: "deciding", decision: "steal" },
      }),
      command,
      { as: "p-decider", ryoChoice },
    );
    expect(screen.getByRole("button", { name: "إيه" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "لا" }));
    await waitFor(() =>
      expect(ryoChoice).toHaveBeenCalledWith({
        itemIndex: 0,
        decision: "trust",
      }),
    );
    expect(ryoChoice).toHaveBeenCalledTimes(1);
    expect(command).not.toHaveBeenCalled();
  });

  it("sends the first read again when it was lost", () => {
    vi.useFakeTimers();
    try {
      const command = vi.fn();
      renderPhone(runtimeWith({ role: "opposing" }), command, {
        as: "p-decider",
      });
      fireEvent.click(screen.getByRole("button", { name: "لا" }));
      expect(command).toHaveBeenCalledTimes(1);
      act(() => void vi.advanceTimersByTime(5_100));
      expect(command).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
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
    expect(after).toHaveTextContent("قروكم! الصح ثمانية");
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
    expect(screen.getByTestId("ryo-phone-act")).toBeInTheDocument();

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

  it("gives the answerer a face to keep, and a teammate no secret", () => {
    const sent = {
      submissions: [{ kind: "answer" }],
      own: {
        role: "answering" as const,
        optionId: "eight",
        secret: "guess",
        answerSent: true,
      },
    };
    const { show, unmount } = renderPhone(runtimeWith(sent));
    expect(screen.getByTestId("ryo-phone-act")).toHaveTextContent(
      "مثّل على لاعب بيتا!",
    );
    expect(screen.getByTestId("ryo-phone-act-line")).toHaveTextContent(
      "هبدة، بس لا تبيّن",
    );
    // Through the confrontation too.
    show(runtimeWith({ ...sent, confront: "steal" }));
    expect(screen.getByTestId("ryo-phone-act")).toBeInTheDocument();
    unmount();
    renderPhone(
      runtimeWith({ assigned: false, submissions: [{ kind: "answer" }] }),
    );
    expect(screen.getByTestId("ryo-phone-act")).toHaveTextContent(
      "عيونكم على الشاشة",
    );
    expect(screen.queryByTestId("ryo-phone-act-line")).toBeNull();
  });

  it("lets only the reader stand by the read or turn it over, one press at a time", () => {
    const command = vi.fn();
    const reader = { role: "opposing", confront: "trust" as const };
    const { show, unmount } = renderPhone(runtimeWith(reader), command, {
      as: "p-decider",
    });
    expect(screen.getByTestId("ryo-phone-confront")).toHaveTextContent(
      "جواب لاعب ألفا؟ قلت",
    );
    expect(screen.getByTestId("ryo-phone-confront-read")).toHaveTextContent(
      "لا، ما بيطلع صح",
    );
    expect(screen.getByTestId("ring-timer")).toHaveTextContent("5");
    fireEvent.click(screen.getByTestId("ryo-phone-change"));
    fireEvent.click(screen.getByTestId("ryo-phone-change"));
    fireEvent.click(screen.getByTestId("ryo-phone-lock"));
    expect(command.mock.calls).toEqual([
      [
        "gameplay-command",
        {
          roundId: "round-1",
          commandType: "change-ryo-read",
          payload: { decision: "steal" },
        },
      ],
    ]);
    // The server's word frees the buttons, and is the word shown.
    show(runtimeWith({ ...reader, confront: "steal", revision: 5 }));
    expect(screen.getByTestId("ryo-phone-confront-read")).toHaveTextContent(
      "إيه، بيطلع صح",
    );
    fireEvent.click(screen.getByTestId("ryo-phone-lock"));
    expect(command).toHaveBeenLastCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "lock-ryo-read",
      payload: {},
    });
    unmount();
    renderPhone(runtimeWith({ ...reader, assigned: false }), command);
    expect(screen.queryByTestId("ryo-phone-lock")).toBeNull();
    expect(screen.getByTestId("ryo-phone-turn-line")).toHaveTextContent(
      "الدور على لاعب بيتا",
    );
  });

  it("does not offer the clip again during the confrontation", () => {
    const item = {
      ...ITEM,
      media: { type: "audio", url: "https://example.test/clip.mp3" },
    };
    const actions = ["submission:create", "mode:replay-ryo-clip"];
    const { unmount } = renderPhone(
      runtimeWith({ item, role: "opposing", actions }),
    );
    expect(screen.getByText("إعادة المقطع")).toBeInTheDocument();
    unmount();
    renderPhone(
      runtimeWith({ item, role: "opposing", actions, confront: "steal" }),
    );
    expect(screen.queryByText("إعادة المقطع")).toBeNull();
  });

  it("does not spoil the reveal while the screen is telling it", () => {
    const at = (resolvedAt: string) =>
      runtimeWith({
        phase: "between_items",
        outcome: { ...resolvedOutcome, resolvedAt },
      });
    const { show } = renderPhone(at("2026-09-05T11:59:55.000Z"));
    expect(screen.getByTestId("ryo-phone-reveal-wait")).toHaveTextContent(
      "لحظة الكشف...",
    );
    expect(document.body).not.toHaveTextContent("ثمانية");
    show(at("2026-09-05T11:59:54.000Z"));
    expect(screen.getByTestId("ryo-phone-after")).toBeInTheDocument();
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
      "ما قروكم! نقطة لكم",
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
    // A match finished under the old rule keeps the −1 it was saved with.
    const after = screen.getByTestId("ryo-phone-after");
    expect(after).toHaveAttribute("data-delta", "-1");
    expect(after).toHaveTextContent("ما قريتوهم!");
  });
});
