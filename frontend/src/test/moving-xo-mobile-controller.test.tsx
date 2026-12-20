import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MovingXoPhonePanel } from "@/features/live-game-session/components/moving-xo-phone-panel";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { MOVING_XO_MODE_KEY } from "@/features/live-game-session/match/moving-xo.presentation";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

const NOW = Date.parse("2026-10-07T00:00:10.000Z");
const clock = vi.hoisted(() => ({ elapsedMs: 0 }));
const TEAMS = [
  { id: "team-alpha", name: "أسود الشمال", active: true },
  { id: "team-beta", name: "صقور الرياض", active: true },
];

vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  () => ({ useLiveSessionClock: () => NOW + clock.elapsedMs }),
);

const board = (cells: Array<string | null>, markOrder = {}) => ({
  cells,
  markOrder,
});

const answerState = (overrides: Record<string, unknown> = {}) => ({
  phase: "answering",
  activeTeamId: "team-alpha",
  board: board([
    "team-alpha",
    "team-beta",
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  ]),
  successfulMoveCount: 2,
  decisivePhase: false,
  pendingMove: false,
  questionsPresented: 3,
  deadlineAt: "2026-10-07T00:00:22.000Z",
  question: {
    contentItemId: "item-1",
    scopeId: "scope-1",
    answerMode: "match",
    prompt: { ar: "ما اسم البطل؟" },
    media: { type: "none", assets: [] },
  },
  ...overrides,
});

const placementState = (overrides: Record<string, unknown> = {}) => ({
  ...answerState(),
  phase: "placement",
  question: undefined,
  deadlineAt: "2026-10-07T00:00:20.000Z",
  board: board(
    [
      "team-alpha",
      "team-beta",
      "team-alpha",
      "team-beta",
      "team-alpha",
      null,
      null,
      null,
      null,
    ],
    { "team-alpha": [0, 2, 4], "team-beta": [1, 3] },
  ),
  // The four empty cells, and the team's oldest mark: it may be kept.
  legalCells: [0, 5, 6, 7, 8],
  expiringCell: 0,
  ...overrides,
});

const runtime = (
  modeState: Record<string, unknown>,
  actions: string[] = [],
  revision = 4,
): GameplayRuntimeSnapshot =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    revision,
    mode: { key: MOVING_XO_MODE_KEY, version: 1, stateSchemaVersion: 1 },
    status: "round-active",
    availableActions: actions,
    activeRound: {
      id: "round-1",
      sequence: 1,
      status: "active",
      modeState,
    },
    modeState,
  }) as unknown as GameplayRuntimeSnapshot;

const context = (gameplayCommand: ReturnType<typeof vi.fn>) =>
  ({
    snapshot: {
      sessionId: "session-1",
      revision: 8,
      serverTimestamp: "2026-10-07T00:00:10.000Z",
      teams: TEAMS,
      participants: [],
      availableActions: [],
    },
    snapshotReceivedAtMs: NOW,
    connection: "connected",
    gameplayCommand,
    resync: vi.fn(),
  }) as never;

const tree = (
  value: GameplayRuntimeSnapshot,
  gameplayCommand: ReturnType<typeof vi.fn>,
) => (
  <LiveSessionContext.Provider value={context(gameplayCommand)}>
    <MovingXoPhonePanel runtime={value} />
  </LiveSessionContext.Provider>
);

const renderPhone = (
  state: Record<string, unknown>,
  actions: string[] = [],
  gameplayCommand = vi.fn(),
) => {
  const view = render(tree(runtime(state, actions), gameplayCommand));
  return { ...view, gameplayCommand };
};

beforeEach(() => {
  clock.elapsedMs = 0;
  window.HTMLMediaElement.prototype.load = vi.fn();
  window.HTMLMediaElement.prototype.play = vi
    .fn()
    .mockImplementation(() => Promise.resolve());
  window.HTMLMediaElement.prototype.pause = vi.fn();
});

describe("Moving XO phone answering", () => {
  it("submits a match answer through the generic gameplay command once", () => {
    const { gameplayCommand } = renderPhone(answerState(), [
      "mode:submit-moving-xo-answer",
    ]);

    fireEvent.change(screen.getByRole("textbox", { name: "الإجابة" }), {
      target: { value: "  كارل  " },
    });
    const form = screen.getByTestId("moving-xo-answer-form");
    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(gameplayCommand).toHaveBeenCalledTimes(1);
    expect(gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "submit-moving-xo-answer",
      payload: { answer: "كارل" },
    });
    expect(screen.getByTestId("moving-xo-answer-pending")).toBeInTheDocument();
  });

  it("submits a projected multiple-choice option without deriving correctness", () => {
    const { gameplayCommand } = renderPhone(
      answerState({
        question: {
          contentItemId: "item-2",
          scopeId: "scope-1",
          answerMode: "multiple_choice",
          prompt: { ar: "اختر الإجابة" },
          options: [
            { id: "a", label: { ar: "ألف" } },
            { id: "b", label: { ar: "باء" } },
          ],
          correctOptionId: "b",
        },
      }),
      ["mode:submit-moving-xo-answer"],
    );

    fireEvent.click(screen.getByRole("button", { name: "باء" }));
    expect(gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "submit-moving-xo-answer",
      payload: { optionId: "b" },
    });
    expect(document.body).not.toHaveTextContent("correctOptionId");
  });

  it("sends an opponent to the television while the other team answers", () => {
    renderPhone(answerState(), []);
    expect(screen.getByTestId("moving-xo-phone-waiting")).toHaveTextContent(
      "الدور على أسود الشمال",
    );
    expect(screen.queryByTestId("moving-xo-question")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByTestId("moving-xo-answer-submit")).toBeNull();
  });

  it("counts 3، 2، 1 before the first puzzle and holds the controls", () => {
    renderPhone(
      answerState({ visibleFrom: "2026-10-07T00:00:11.500Z" }),
      ["mode:submit-moving-xo-answer"],
    );
    expect(screen.getByTestId("moving-xo-phone-count")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("reconstructs question-pending and answering directly from snapshots", () => {
    const view = renderPhone(
      answerState({
        phase: "question-pending",
        question: undefined,
        deadlineAt: null,
      }),
    );
    expect(screen.getByTestId("moving-xo-phone-waiting")).toBeInTheDocument();
    expect(screen.queryByTestId("moving-xo-timer")).toBeNull();

    view.rerender(
      tree(
        runtime(answerState(), ["mode:submit-moving-xo-answer"], 5),
        view.gameplayCommand,
      ),
    );
    expect(
      screen.getByRole("textbox", { name: "الإجابة" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("moving-xo-timer")).toHaveTextContent("12");
  });
});

describe("Moving XO phone placement", () => {
  it("transitions from an answer snapshot to authoritative placement controls", () => {
    const command = vi.fn();
    const view = render(
      tree(runtime(answerState(), ["mode:submit-moving-xo-answer"]), command),
    );
    expect(
      screen.getByRole("textbox", { name: "الإجابة" }),
    ).toBeInTheDocument();

    view.rerender(
      tree(
        runtime(placementState(), ["mode:place-moving-xo-mark"], 5),
        command,
      ),
    );
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByTestId("moving-xo-board")).toBeInTheDocument();
  });

  it("makes only projected legal cells tappable", () => {
    const { gameplayCommand } = renderPhone(placementState(), [
      "mode:place-moving-xo-mark",
    ]);

    expect(screen.getByTestId("moving-xo-cell-2")).toBeDisabled();
    expect(screen.getByTestId("moving-xo-cell-1")).toBeDisabled();
    expect(screen.getByTestId("moving-xo-cell-5")).toBeEnabled();

    fireEvent.click(screen.getByTestId("moving-xo-cell-5"));

    expect(gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "place-moving-xo-mark",
      payload: { cell: 5 },
    });
    expect(
      screen.getByTestId("moving-xo-placement-pending"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("moving-xo-cell-0")).toHaveAttribute(
      "data-owner",
      "team-alpha",
    );
  });

  it("lets the mark about to move be kept where it is, and says so", () => {
    const { gameplayCommand } = renderPhone(placementState(), [
      "mode:place-moving-xo-mark",
    ]);
    const oldest = screen.getByTestId("moving-xo-cell-0");
    expect(oldest).toBeEnabled();
    expect(oldest).toHaveAttribute("data-legal", "true");
    expect(oldest).toHaveAccessibleName(/تنتقل أو تثبت مكانها/);
    const board = screen.getByTestId("moving-xo-board");
    expect(board).toHaveTextContent("ثبّتوها");
    expect(board).not.toHaveTextContent("بتنتقل");
    expect(
      screen.getByText("حطوها في مربع فاضي، أو ثبّتوها مكانها"),
    ).toBeInTheDocument();

    fireEvent.click(oldest);
    expect(gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "place-moving-xo-mark",
      payload: { cell: 0 },
    });
  });

  it("offers no keeping when the server does not", () => {
    // A server from before the rule: the mark still leaves wherever they tap.
    renderPhone(placementState({ legalCells: [5, 6, 7, 8] }), [
      "mode:place-moving-xo-mark",
    ]);
    expect(screen.getByTestId("moving-xo-cell-0")).toBeDisabled();
    expect(screen.getByTestId("moving-xo-board")).toHaveTextContent("بتنتقل");
    expect(document.body).not.toHaveTextContent("ثبّتوها");
  });

  it.each([
    ["team-alpha", "علامتكم ثابتة مكانها!", "الدور على صقور الرياض"],
    ["team-beta", "ثبّتوا علامتهم!", "جاكم الدور"],
  ])("tells %s's phone that the mark was kept", (teamId, title, line) => {
    const kept = answerState({
      activeTeamId: "team-beta",
      board: placementState().board,
      lastMoveJson: JSON.stringify({
        teamId: "team-alpha",
        cell: 0,
        fromCell: 0,
        decisiveStarted: false,
        resolvedAt: "2026-10-07T00:00:09.000Z",
      }),
    });
    const actions =
      teamId === "team-beta" ? ["mode:submit-moving-xo-answer"] : [];
    const phone = () => (
      <LiveSessionContext.Provider
        value={
          {
            ...(context(vi.fn()) as object),
            snapshot: {
              sessionId: "session-1",
              revision: 8,
              serverTimestamp: "2026-10-07T00:00:10.000Z",
              teams: TEAMS,
              participants: [{ id: "me", displayName: "نورة", teamId }],
              availableActions: [],
            },
          } as never
        }
      >
        <MobileGameplayShell participantId="me">
          <MovingXoPhonePanel runtime={runtime(kept, actions)} />
        </MobileGameplayShell>
      </LiveSessionContext.Provider>
    );
    const view = render(phone());
    expect(screen.getByTestId("moving-xo-phone-kept")).toHaveTextContent(title);
    expect(screen.getByTestId("moving-xo-phone-kept")).toHaveTextContent(line);

    clock.elapsedMs = 3_000;
    view.rerender(phone());
    expect(screen.queryByTestId("moving-xo-phone-kept")).toBeNull();
  });

  it("converges when the turn moves on without keeping stale pending UI", () => {
    const command = vi.fn();
    const view = render(
      tree(runtime(placementState(), ["mode:place-moving-xo-mark"]), command),
    );
    fireEvent.click(screen.getByTestId("moving-xo-cell-5"));
    expect(
      screen.getByTestId("moving-xo-placement-pending"),
    ).toBeInTheDocument();

    view.rerender(
      tree(
        runtime(
          answerState({
            activeTeamId: "team-beta",
            board: board([
              "team-alpha",
              "team-beta",
              "team-alpha",
              "team-beta",
              "team-alpha",
              null,
              "team-alpha",
              null,
              null,
            ]),
          }),
          [],
          5,
        ),
        command,
      ),
    );
    expect(screen.queryByTestId("moving-xo-placement-pending")).toBeNull();
    expect(screen.getByTestId("moving-xo-phone-waiting")).toHaveTextContent(
      "الدور على صقور الرياض",
    );
  });

  it("removes placement controls on timeout and never preserves a local mark", () => {
    const command = vi.fn();
    const view = render(
      tree(runtime(placementState(), ["mode:place-moving-xo-mark"]), command),
    );
    const originalOwner = screen.getByTestId("moving-xo-cell-5").dataset.owner;

    view.rerender(
      tree(runtime(answerState({ activeTeamId: "team-beta" }), [], 5), command),
    );
    // The other team's turn: the board stays in view, but nothing is tappable.
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByTestId("moving-xo-phone-waiting")).toBeInTheDocument();
    expect(originalOwner).toBe("empty");
    expect(command).not.toHaveBeenCalled();
  });

  it("sends an opponent to the television while the other team places", () => {
    renderPhone(
      placementState({ legalCells: undefined, expiringCell: undefined }),
      [],
    );
    expect(screen.getByTestId("moving-xo-phone-waiting")).toBeInTheDocument();
    expect(screen.getByTestId("moving-xo-cell-5").tagName).toBe("DIV");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("reconnects directly into an expiring placement window", () => {
    renderPhone(placementState(), ["mode:place-moving-xo-mark"]);
    expect(screen.getByTestId("moving-xo-cell-5")).toBeEnabled();
    expect(screen.getByTestId("moving-xo-timer")).toHaveTextContent("10");
  });
});

describe("Moving XO phone completion", () => {
  it.each([
    ["win", "فاز أسود الشمال"],
    ["draw", "تعادل"],
  ])("reconstructs a completed %s snapshot", (outcome, copy) => {
    renderPhone(
      answerState({
        phase: "completed",
        outcome,
        winningTeamId: outcome === "win" ? "team-alpha" : undefined,
        question: undefined,
        deadlineAt: null,
        board: board([
          "team-alpha",
          "team-alpha",
          "team-alpha",
          "team-beta",
          "team-beta",
          null,
          null,
          null,
          null,
        ]),
      }),
    );
    expect(screen.getByTestId("moving-xo-phone-terminal")).toHaveTextContent(
      copy,
    );
    expect(screen.getByTestId("moving-xo-board")).toBeInTheDocument();
  });

  it("explains neutral content exhaustion", () => {
    renderPhone(
      answerState({
        phase: "completed",
        outcome: "content-exhausted",
        winningTeamId: undefined,
        question: undefined,
        deadlineAt: null,
      }),
    );
    expect(screen.getByTestId("moving-xo-phone-terminal")).toHaveTextContent(
      "انتهت الألغاز المتاحة لهذا التحدي، وتنتهي الجولة بدون فائز.",
    );
  });
});

/**
 * One phone carries each turn (approved global-captain policy, superseding the
 * open-team first-commit rule): the holder answers and places; a teammate,
 * though the server offers the team its commands, coaches.
 */
describe("the turn holder", () => {
  const ANSWER = "mode:submit-moving-xo-answer";
  const PLACE = "mode:place-moving-xo-mark";

  it("sends the holder's assignment with the placement", () => {
    const { gameplayCommand } = renderPhone(
      placementState({ isAssignedActor: true, ownAssignmentSequence: 7 }),
      [PLACE],
    );
    fireEvent.click(screen.getByTestId("moving-xo-cell-5"));
    expect(gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "place-moving-xo-mark",
      payload: { cell: 5, assignmentSequence: 7 },
    });
  });

  it("shows a teammate the holder's puzzle screen, locked", () => {
    renderPhone(
      answerState({ isAssignedActor: false, assignedParticipantId: "p-9" }),
      [ANSWER],
    );
    const card = screen.getByTestId("moving-xo-phone-coaching");
    expect(card).toHaveAttribute("data-watch-only", "true");
    expect(card).toHaveTextContent("القرار عند زميلكم");
    expect(screen.getByTestId("moving-xo-prompt")).toHaveTextContent(
      "ما اسم البطل؟",
    );
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("shows a teammate the holder's board during placement, locked", () => {
    const { gameplayCommand } = renderPhone(
      placementState({ isAssignedActor: false, assignedParticipantId: "p-9" }),
      [PLACE],
    );
    expect(screen.getByTestId("moving-xo-phone-coaching")).toHaveAttribute(
      "data-watch-only",
      "true",
    );
    fireEvent.click(screen.getByTestId("moving-xo-cell-5"));
    expect(gameplayCommand).not.toHaveBeenCalled();
  });

  it("keeps the whole-team rule when the server says nothing", () => {
    const { gameplayCommand } = renderPhone(placementState(), [PLACE]);
    fireEvent.click(screen.getByTestId("moving-xo-cell-5"));
    expect(gameplayCommand).toHaveBeenCalledWith(
      "gameplay-command",
      expect.objectContaining({ payload: { cell: 5 } }),
    );
  });
});

describe("a missed answer, on the phones", () => {
  const ANSWER = ["mode:submit-moving-xo-answer"];
  /** The server has already handed the turn to beta when a phone hears of it. */
  const missed = (
    answer: Record<string, unknown> = {},
    overrides: Record<string, unknown> = {},
  ) =>
    answerState({
      activeTeamId: "team-beta",
      question: { ...answerState().question, contentItemId: "item-2" },
      deadlineAt: "2026-10-07T00:01:12.000Z",
      lastAnswerRevealJson: JSON.stringify({
        teamId: "team-alpha",
        contentItemId: "item-1",
        answerMode: "multiple_choice",
        submittedAnswer: "ب",
        correct: false,
        correctAnswer: "ج",
        resolvedAt: "2026-10-07T00:00:09.000Z",
        ...answer,
      }),
      ...overrides,
    });
  const phoneOf = (
    teamId: string,
    state: Record<string, unknown>,
    actions: string[] = [],
  ) => (
    <LiveSessionContext.Provider
      value={
        {
          ...(context(vi.fn()) as Record<string, unknown>),
          snapshot: {
            sessionId: "session-1",
            revision: 8,
            serverTimestamp: "2026-10-07T00:00:10.000Z",
            teams: TEAMS,
            participants: [{ id: "me", displayName: "معاذ", teamId }],
            availableActions: [],
          },
        } as never
      }
    >
      <MobileGameplayShell participantId="me">
        <MovingXoPhonePanel runtime={runtime(state, actions)} />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>
  );
  const noBoard = () =>
    expect(screen.queryByTestId("moving-xo-board")).toBeNull();

  it("says a wrong choice is wrong, what it was, the right one and whose turn", () => {
    render(phoneOf("team-alpha", missed()));
    const wrong = screen.getByTestId("moving-xo-phone-wrong");
    expect(wrong).toHaveTextContent("غلط!");
    expect(wrong).toHaveTextContent("اخترتوا ب");
    expect(wrong).toHaveTextContent("الجواب ج");
    expect(wrong).toHaveTextContent("الدور على صقور الرياض");
    noBoard();
  });

  it("repeats a wrong typed answer as it was sent", () => {
    render(
      phoneOf(
        "team-alpha",
        missed({
          answerMode: "match",
          submittedAnswer: "كتاب",
          correctAnswer: "الخريطة",
        }),
      ),
    );
    const wrong = screen.getByTestId("moving-xo-phone-wrong");
    expect(wrong).toHaveTextContent("قلتوا كتاب");
    expect(wrong).toHaveTextContent("الجواب الخريطة");
    noBoard();
  });

  it("says the time ran out, not that an answer was wrong", () => {
    render(phoneOf("team-alpha", missed({ submittedAnswer: "" })));
    const wrong = screen.getByTestId("moving-xo-phone-wrong");
    expect(wrong).toHaveTextContent("خلص الوقت!");
    expect(wrong).not.toHaveTextContent("غلط");
    expect(wrong).not.toHaveTextContent("اخترتوا");
    noBoard();
  });

  it("tells the other team they missed and the turn is here, then opens its puzzle with the whole clock", () => {
    const state = missed({}, { isAssignedActor: true });
    const { rerender } = render(phoneOf("team-beta", state, ANSWER));
    const handed = screen.getByTestId("moving-xo-phone-handed");
    expect(handed).toHaveTextContent("جاكم الدور");
    expect(handed).toHaveTextContent("أسود الشمال غلطوا");
    expect(screen.queryByTestId("moving-xo-answer-form")).toBeNull();
    noBoard();

    clock.elapsedMs = 2_000;
    rerender(phoneOf("team-beta", state, ANSWER));
    expect(screen.queryByTestId("moving-xo-phone-handed")).toBeNull();
    expect(screen.getByTestId("moving-xo-answer-input")).toHaveFocus();
    expect(screen.getByTestId("moving-xo-timer")).toHaveTextContent("60");
  });

  it("tells the other team when the clock ran out", () => {
    render(phoneOf("team-beta", missed({ submittedAnswer: "" })));
    expect(screen.getByTestId("moving-xo-phone-handed")).toHaveTextContent(
      "أسود الشمال خلص وقتهم",
    );
  });

  it("goes back to the waiting board when the beat ends", () => {
    const { rerender } = render(phoneOf("team-alpha", missed()));
    clock.elapsedMs = 2_000;
    rerender(phoneOf("team-alpha", missed()));
    expect(screen.queryByTestId("moving-xo-phone-wrong")).toBeNull();
    expect(screen.getByTestId("moving-xo-phone-waiting")).toHaveTextContent(
      "الدور على صقور الرياض",
    );
    expect(screen.getByTestId("moving-xo-board")).toBeInTheDocument();
  });

  it("keeps a right answer on «صح عليكم!» and the board", () => {
    render(
      phoneOf(
        "team-alpha",
        placementState({
          isAssignedActor: true,
          lastAnswerRevealJson: JSON.stringify({
            teamId: "team-alpha",
            contentItemId: "item-1",
            answerMode: "multiple_choice",
            submittedAnswer: "ج",
            correct: true,
            correctAnswer: "ج",
            resolvedAt: "2026-10-07T00:00:09.000Z",
          }),
        }),
        ["mode:place-moving-xo-mark"],
      ),
    );
    expect(screen.queryByTestId("moving-xo-phone-wrong")).toBeNull();
    expect(screen.getByText("صح عليكم!")).toBeInTheDocument();
    expect(screen.getByTestId("moving-xo-board")).toBeInTheDocument();
  });
});
