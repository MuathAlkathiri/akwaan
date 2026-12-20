import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MovingXoScreen } from "@/features/live-game-session/components/moving-xo-screen";
import { MOVING_XO_MODE_KEY } from "@/features/live-game-session/match/moving-xo.presentation";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

const NOW = Date.parse("2026-10-07T00:00:10.000Z");
const PROMPT = "ما اسم المدينة التي يظهر شعارها؟";
const TEAMS = [
  { id: "team-alpha", name: "أسود الشمال", active: true },
  { id: "team-beta", name: "صقور الرياض", active: true },
];

vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  () => ({ useLiveSessionClock: () => NOW }),
);

vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    snapshot: {
      sessionId: "session-1",
      serverTimestamp: "2026-10-07T00:00:10.000Z",
      teams: TEAMS,
      participants: [],
    },
    snapshotReceivedAtMs: NOW,
    connection: "connected",
  }),
}));

const board = (cells: Array<string | null>, markOrder = {}) => ({
  cells,
  markOrder,
});

const baseState = (overrides: Record<string, unknown> = {}) => ({
  phase: "answering",
  activeTeamId: "team-alpha",
  board: board(
    ["team-alpha", "team-beta", null, null, null, null, null, null, null],
    { "team-alpha": [0], "team-beta": [1] },
  ),
  successfulMoveCount: 2,
  decisivePhase: false,
  pendingMove: false,
  questionsPresented: 3,
  deadlineAt: "2026-10-07T00:00:22.000Z",
  question: {
    contentItemId: "item-1",
    scopeId: "scope-1",
    answerMode: "match",
    prompt: { ar: PROMPT },
    media: { type: "none", assets: [] },
    acceptedAnswers: ["سر لا يجب عرضه"],
    correctOptionId: "answer-secret",
  },
  ...overrides,
});

const runtime = (
  modeState: Record<string, unknown>,
  revision = 4,
): GameplayRuntimeSnapshot =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    revision,
    mode: { key: MOVING_XO_MODE_KEY, version: 1, stateSchemaVersion: 1 },
    status: "round-active",
    availableActions: [],
    activeRound: {
      id: "round-1",
      sequence: 1,
      status: "active",
      modeState,
    },
    modeState,
  }) as unknown as GameplayRuntimeSnapshot;

beforeEach(() => {
  window.HTMLMediaElement.prototype.load = vi.fn();
  window.HTMLMediaElement.prototype.play = vi
    .fn()
    .mockImplementation(() => Promise.resolve());
  window.HTMLMediaElement.prototype.pause = vi.fn();
});

const reveal = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    teamId: "team-alpha",
    contentItemId: "item-1",
    answerMode: "match",
    submittedAnswer: "دبي",
    correct: false,
    correctAnswer: "الرياض",
    resolvedAt: "2026-10-07T00:00:09.000Z",
    ...over,
  });

describe("Moving XO shared screen", () => {
  it("keeps the authoritative board in a stable question-pending state", () => {
    render(
      <MovingXoScreen
        runtime={runtime(
          baseState({
            phase: "question-pending",
            deadlineAt: null,
            question: undefined,
          }),
        )}
      />,
    );

    expect(screen.getByTestId("moving-xo-board")).toBeInTheDocument();
    expect(screen.getByTestId("moving-xo-screen")).toHaveAttribute(
      "data-moment",
      "pending",
    );
    expect(screen.getByTestId("play-subtitle")).toHaveTextContent(
      "نجهّز اللغز الجاي",
    );
    expect(screen.queryByTestId("moving-xo-timer")).toBeNull();
    expect(document.body).not.toHaveTextContent(PROMPT);
  });

  it("renders the puzzle, whose turn, ownership and server deadline without leaking answer truth", () => {
    render(<MovingXoScreen runtime={runtime(baseState())} />);

    expect(screen.getByTestId("play-title")).toHaveTextContent(PROMPT);
    expect(screen.getByTestId("moving-xo-screen")).toHaveAttribute(
      "data-moment",
      "question",
    );
    expect(screen.getByTestId("moving-xo-cell-0")).toHaveAttribute(
      "data-owner",
      "team-alpha",
    );
    expect(screen.getByTestId("moving-xo-cell-1")).toHaveAttribute(
      "data-owner",
      "team-beta",
    );
    expect(screen.getByTestId("moving-xo-timer")).toHaveTextContent("12");
    expect(document.body).toHaveTextContent("ينتظرون");
    expect(document.body).not.toHaveTextContent("سر لا يجب عرضه");
    expect(document.body).not.toHaveTextContent("answer-secret");
  });

  it("puts word choices on the screen, letters it leaves to the picture", () => {
    const view = render(
      <MovingXoScreen
        runtime={runtime(
          baseState({
            question: {
              contentItemId: "item-2",
              scopeId: "scope-1",
              answerMode: "multiple_choice",
              prompt: { ar: "أي خيار صحيح؟" },
              options: [
                { id: "a", label: { ar: "الخيار الأول" } },
                { id: "b", label: { ar: "الخيار الثاني" } },
              ],
            },
          }),
        )}
      />,
    );
    const options = screen.getByTestId("moving-xo-public-options");
    expect(options).toHaveTextContent("الخيار الأول");
    expect(options).toHaveTextContent("الخيار الثاني");

    view.rerender(
      <MovingXoScreen
        runtime={runtime(
          baseState({
            question: {
              contentItemId: "item-3",
              scopeId: "scope-1",
              answerMode: "multiple_choice",
              prompt: { ar: "أي شكل؟" },
              options: [
                { id: "a", label: { ar: "أ" } },
                { id: "b", label: { ar: "ب" } },
              ],
            },
          }),
          5,
        )}
      />,
    );
    expect(screen.queryByTestId("moving-xo-public-options")).toBeNull();
  });

  it("marks the mark about to move, and asks where the right answer goes", () => {
    render(
      <MovingXoScreen
        runtime={runtime(
          baseState({
            phase: "placement",
            deadlineAt: "2026-10-07T00:00:17.000Z",
            question: undefined,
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
            lastAnswerRevealJson: reveal({
              correct: true,
              submittedAnswer: "الرياض",
              resolvedAt: "2026-10-07T00:00:07.000Z",
            }),
          }),
        )}
      />,
    );

    expect(screen.getByTestId("play-title")).toHaveTextContent(
      "صح عليهم! وين يحطونها؟",
    );
    expect(screen.getByTestId("play-subtitle")).toHaveTextContent("الرياض");
    expect(screen.getByTestId("moving-xo-timer")).toHaveTextContent("7");
    expect(screen.getByTestId("moving-xo-cell-0")).toHaveAttribute(
      "data-expiring",
      "true",
    );
    // The room's screen is never a control.
    expect(screen.queryByRole("button", { name: /الخانة/ })).toBeNull();
  });

  it("draws a wrong answer as its own beat: what they said and the answer", () => {
    render(
      <MovingXoScreen
        runtime={runtime(
          baseState({
            activeTeamId: "team-beta",
            deadlineAt: "2026-10-07T00:01:12.000Z",
            lastAnswerRevealJson: reveal(),
          }),
        )}
      />,
    );
    expect(screen.getByTestId("moving-xo-screen")).toHaveAttribute(
      "data-moment",
      "wrong",
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent(
      "غلط! راحت عليهم الحركة",
    );
    expect(screen.getByTestId("play-subtitle")).toHaveTextContent("الرياض");
    expect(document.body).toHaveTextContent("قالوا دبي");
  });

  it("draws the move, then the next turn once the beat is over", () => {
    const moved = baseState({
      activeTeamId: "team-beta",
      board: board(
        [null, "team-beta", "team-alpha", null, "team-alpha", "team-alpha", null, null, null],
        { "team-alpha": [2, 4, 5], "team-beta": [1] },
      ),
      lastMoveJson: JSON.stringify({
        teamId: "team-alpha",
        cell: 5,
        fromCell: 0,
        decisiveStarted: false,
        resolvedAt: "2026-10-07T00:00:09.000Z",
      }),
    });
    const view = render(<MovingXoScreen runtime={runtime(moved)} />);
    expect(screen.getByTestId("play-title")).toHaveTextContent(
      "نقلوا علامتهم!",
    );
    expect(view.container.querySelector("[data-move='flight']")).not.toBeNull();
    expect(screen.getByTestId("moving-xo-cell-5")).toHaveAttribute(
      "data-owner",
      "team-alpha",
    );

    view.rerender(
      <MovingXoScreen
        runtime={runtime(
          {
            ...moved,
            lastMoveJson: JSON.stringify({
              teamId: "team-alpha",
              cell: 5,
              fromCell: 0,
              decisiveStarted: false,
              resolvedAt: "2026-10-07T00:00:05.000Z",
            }),
          },
          5,
        )}
      />,
    );
    expect(screen.getByTestId("moving-xo-screen")).toHaveAttribute(
      "data-moment",
      "question",
    );
  });

  const keptState = (over: Record<string, unknown> = {}) =>
    baseState({
      activeTeamId: "team-beta",
      board: board(
        ["team-alpha", "team-beta", "team-alpha", null, "team-alpha", null, null, null, null],
        { "team-alpha": [2, 4, 0], "team-beta": [1] },
      ),
      lastMoveJson: JSON.stringify({
        teamId: "team-alpha",
        cell: 0,
        fromCell: 0,
        decisiveStarted: false,
        resolvedAt: "2026-10-07T00:00:09.000Z",
        ...over,
      }),
    });

  it("says a mark was kept in place, with nothing flying", () => {
    const view = render(<MovingXoScreen runtime={runtime(keptState())} />);
    expect(screen.getByTestId("play-title")).toHaveTextContent(
      "ثبّتوا علامتهم!",
    );
    expect(document.body).not.toHaveTextContent("نقلوا علامتهم!");
    expect(view.container.querySelector("[data-move='flight']")).toBeNull();
    expect(view.container.querySelector("[data-move='landing']")).not.toBeNull();
    expect(screen.getByTestId("moving-xo-cell-0")).toHaveAttribute(
      "data-owner",
      "team-alpha",
    );
  });

  it("still says a mark was kept when keeping it opened الحسم", () => {
    render(
      <MovingXoScreen
        runtime={runtime({
          ...keptState({ decisiveStarted: true }),
          decisivePhase: true,
        })}
      />,
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent("الحسم!");
    expect(screen.getByTestId("play-subtitle")).toHaveTextContent(
      "ثبّتوا علامتهم",
    );
  });

  it("announces الحسم when it starts, and fades nothing from then on", () => {
    render(
      <MovingXoScreen
        runtime={runtime(
          baseState({
            activeTeamId: "team-beta",
            decisivePhase: true,
            expiringCell: undefined,
            board: board(
              ["team-alpha", "team-beta", "team-alpha", "team-beta", "team-alpha", "team-beta", null, null, null],
              { "team-alpha": [0, 2, 4], "team-beta": [1, 3, 5] },
            ),
            lastMoveJson: JSON.stringify({
              teamId: "team-beta",
              cell: 5,
              fromCell: null,
              decisiveStarted: true,
              resolvedAt: "2026-10-07T00:00:09.000Z",
            }),
          }),
        )}
      />,
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent("الحسم!");
    expect(document.querySelector("[data-expiring='true']")).toBeNull();
  });

  it("reconstructs authoritative win and draw terminal boards", () => {
    const winState = baseState({
      phase: "completed",
      outcome: "win",
      winningTeamId: "team-alpha",
      deadlineAt: null,
      question: undefined,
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
    });
    const view = render(<MovingXoScreen runtime={runtime(winState)} />);
    expect(screen.getByTestId("play-title")).toHaveTextContent(
      "3 على خط واحد!",
    );
    expect(screen.getByTestId("play-subtitle")).toHaveTextContent(
      "التحدي لأسود الشمال",
    );
    for (const cell of [0, 1, 2]) {
      expect(screen.getByTestId(`moving-xo-cell-${cell}`)).toHaveAttribute(
        "data-winning",
        "true",
      );
    }

    view.rerender(
      <MovingXoScreen
        runtime={runtime(
          baseState({
            phase: "completed",
            outcome: "draw",
            deadlineAt: null,
            question: undefined,
            board: board([
              "team-alpha",
              "team-beta",
              "team-alpha",
              "team-alpha",
              "team-beta",
              "team-beta",
              "team-beta",
              "team-alpha",
              "team-beta",
            ]),
          }),
          6,
        )}
      />,
    );
    expect(screen.getByTestId("moving-xo-screen")).toHaveAttribute(
      "data-moment",
      "draw",
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent("تعادل");
    expect(document.querySelector("[data-winning='true']")).toBeNull();
  });

  it("explains content exhaustion as a neutral terminal state", () => {
    render(
      <MovingXoScreen
        runtime={runtime(
          baseState({
            phase: "completed",
            outcome: "content-exhausted",
            deadlineAt: null,
            question: undefined,
          }),
        )}
      />,
    );
    expect(document.body).toHaveTextContent(
      "انتهت الألغاز المتاحة لهذا التحدي، وتنتهي الجولة بدون فائز.",
    );
  });

  it("counts 3، 2، 1 before the first puzzle, then shows it", () => {
    render(
      <MovingXoScreen
        runtime={runtime(
          baseState({ visibleFrom: "2026-10-07T00:00:11.500Z" }),
        )}
      />,
    );
    expect(screen.getByTestId("moving-xo-tv-count")).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(PROMPT);
  });
});

describe("Moving XO scope chip", () => {
  it("names the scope while the challenge is on", () => {
    render(
      <MovingXoScreen
        runtime={
          {
            ...runtime(baseState()),
            scope: { name: "عواصم العالم" },
          } as GameplayRuntimeSnapshot
        }
      />,
    );
    expect(screen.getByTestId("play-scope")).toHaveTextContent("عواصم العالم");
  });

  it("draws nothing until the server sends a scope", () => {
    render(<MovingXoScreen runtime={runtime(baseState())} />);
    expect(screen.queryByTestId("play-scope")).toBeNull();
  });
});
