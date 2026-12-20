import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { revealTitleSize } from "@/features/live-game-session/components/laqatha-tv-screen";

const mocks = vi.hoisted(() => ({
  gameplayCommand: vi.fn(),
  connection: "connected",
  nowMs: Date.parse("2026-01-01T00:00:10Z"),
}));

vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  () => ({ useLiveSessionClock: () => mocks.nowMs }),
);
vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    snapshot: {
      teams: [
        { id: "team-a", name: "ألفا" },
        { id: "team-b", name: "بيتا" },
      ],
      participants: [
        { id: "p-a1", displayName: "محمد", teamId: "team-a", avatarKey: "astronaut" },
        { id: "p-a2", displayName: "سارة", teamId: "team-a", avatarKey: "star" },
        { id: "p-b1", displayName: "خالد", teamId: "team-b", avatarKey: "rocket" },
      ],
      serverTimestamp: "2026-01-01T00:00:10Z",
    },
    snapshotReceivedAtMs: mocks.nowMs,
    gameplayCommand: mocks.gameplayCommand,
    connection: mocks.connection,
  }),
}));

import { LaqathaGameplayPanel } from "@/features/live-game-session/components/laqatha-gameplay-panel";

const textClue = (order: number) => ({
  order,
  value: 6 - order,
  modality: "text" as const,
  text: { ar: `دليل ${order}` },
});

const state = (overrides: Record<string, unknown> = {}) => ({
  phase: "revealing",
  currentQuestionIndex: 0,
  questionCount: 3,
  revealedClueCount: 2,
  currentReward: 4,
  cluesJson: JSON.stringify([textClue(1), textClue(2)]),
  claimOwnerTeamId: null,
  failedTeamIdsJson: "[]",
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  deadlineAt: "2026-01-01T00:00:13Z",
  ...overrides,
});

const runtime = (modeState: Record<string, unknown>, actions: string[] = []) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    status: "round-active",
    revision: 1,
    mode: { key: "laqatha", version: 1, stateSchemaVersion: 1 },
    modeState,
    activeRound: { id: "round-1", status: "active" },
    availableActions: actions,
    completedRounds: [],
    transitions: [],
    serverTimestamp: "2026-01-01T00:00:10Z",
  }) as never;

beforeEach(() => mocks.gameplayCommand.mockReset());

describe("القطها", () => {
  it("drops the revealed clues as numbered cards, newest large, the rest as dashed places", () => {
    render(
      <LaqathaGameplayPanel runtime={runtime(state())} actor="shared-screen" />,
    );
    const ladder = screen.getByTestId("laqatha-clues");
    expect(screen.getByTestId("laqatha-clue-1")).toHaveTextContent("5");
    expect(screen.getByTestId("laqatha-clue-2")).toHaveAttribute(
      "data-current",
      "true",
    );
    expect(ladder).toHaveTextContent("الدليل 3");
    expect(ladder).toHaveTextContent("الدليل 5");
    expect(ladder).not.toHaveTextContent("دليل 3 ");
    expect(screen.getByTestId("play-title")).toHaveTextContent("وش اسم الفيلم؟");
    expect(screen.getByText("الفيلم 1 من 3")).toBeInTheDocument();
    expect(screen.getAllByText("اللي يعرفه يلقطها")).toHaveLength(2);
  });

  it("labels the clue clock and the claimer's answer clock differently, the answer window on a 25-second ring", () => {
    const { rerender } = render(
      <LaqathaGameplayPanel runtime={runtime(state())} actor="shared-screen" />,
    );
    expect(screen.getByTestId("laqatha-timer-label")).toHaveTextContent(
      "الدليل الجاي",
    );
    rerender(
      <LaqathaGameplayPanel
        runtime={runtime(
          state({
            phase: "claiming",
            claimOwnerTeamId: "team-a",
            cluesJson: "[]",
            deadlineAt: "2026-01-01T00:00:27Z",
          }),
        )}
        actor="shared-screen"
      />,
    );
    expect(screen.getByTestId("laqatha-timer-label")).toHaveTextContent(
      "وقت الجواب",
    );
    // 17 of 25 seconds left: the ring is not yet urgent.
    expect(screen.getByTestId("ring-timer")).toHaveAttribute(
      "data-urgent",
      "false",
    );
  });

  it("shows who grabbed instead of the clues while a team types", () => {
    render(
      <LaqathaGameplayPanel
        runtime={runtime(
          state({
            phase: "claiming",
            claimOwnerTeamId: "team-a",
            claimOwnerParticipantId: "p-a2",
            currentReward: 3,
            cluesJson: "[]",
            deadlineAt: "2026-01-01T00:00:27Z",
          }),
        )}
        actor="shared-screen"
      />,
    );
    expect(screen.queryByTestId("laqatha-clues")).toBeNull();
    expect(screen.getByTestId("laqatha-grabbed")).toHaveTextContent(
      "اللقطة عند سارة",
    );
    expect(screen.getByTestId("laqatha-reward")).toHaveTextContent("3");
    expect(screen.getByText("الكتابة عند سارة")).toBeInTheDocument();
    expect(screen.getByTestId("play-title")).toHaveTextContent("ألفا يجاوبون");
  });

  it("says which team is out and what it wrote, while the other plays on", () => {
    render(
      <LaqathaGameplayPanel
        runtime={runtime(
          state({
            failedTeamIdsJson: JSON.stringify(["team-a"]),
            failedAnswersJson: JSON.stringify({ "team-a": "Inception" }),
          }),
        )}
        actor="shared-screen"
      />,
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent("غلط! باقي بيتا");
    expect(screen.getByText("ألفا طلعوا من هالفيلم")).toBeInTheDocument();
    expect(screen.getByText("Inception")).toBeInTheDocument();
  });

  it("renders image and audio clues without a library", () => {
    const modeState = state({
      revealedClueCount: 3,
      cluesJson: JSON.stringify([
        textClue(1),
        {
          order: 2,
          value: 4,
          modality: "image",
          media: { type: "image", assets: [{ url: "https://cdn/c2.webp" }] },
        },
        {
          order: 3,
          value: 3,
          modality: "audio",
          media: { type: "audio", assets: [{ url: "https://cdn/c3.mp3" }] },
        },
      ]),
    });
    render(
      <LaqathaGameplayPanel runtime={runtime(modeState)} actor="shared-screen" />,
    );
    expect(
      screen.getByTestId("laqatha-clue-2").querySelector("img"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("laqatha-audio-3")).toBeInTheDocument();
  });

  it("lays the cards two by two when the newest clue is a picture", () => {
    const modeState = state({
      revealedClueCount: 2,
      cluesJson: JSON.stringify([
        textClue(1),
        {
          order: 2,
          value: 4,
          modality: "image",
          media: { type: "image", assets: [{ url: "https://cdn/c2.webp" }] },
        },
      ]),
    });
    render(
      <LaqathaGameplayPanel runtime={runtime(modeState)} actor="shared-screen" />,
    );
    expect(screen.getByTestId("laqatha-clues")).toHaveAttribute(
      "data-layout",
      "pairs",
    );
  });

  it("holds the first movie behind the 3-2-1 count on the TV and the phone", () => {
    const counting = state({
      currentQuestionIndex: 0,
      revealedClueCount: 1,
      cluesJson: JSON.stringify([textClue(1)]),
      visibleFrom: "2026-01-01T00:00:12Z",
      canClaim: true,
    });
    const { rerender } = render(
      <LaqathaGameplayPanel runtime={runtime(counting)} actor="shared-screen" />,
    );
    expect(screen.getByTestId("laqatha-tv-count")).toHaveTextContent("القطها");
    expect(screen.queryByTestId("laqatha-clues")).toBeNull();
    rerender(
      <LaqathaGameplayPanel
        runtime={runtime(counting, ["mode:claim-laqatha"])}
        actor="participant"
      />,
    );
    expect(screen.getByTestId("laqatha-phone-count")).toBeInTheDocument();
    expect(screen.queryByTestId("laqatha-claim")).toBeNull();
    // Once clue 1 is up, the count is gone and the ladder is back.
    rerender(
      <LaqathaGameplayPanel
        runtime={runtime({ ...counting, visibleFrom: "2026-01-01T00:00:09Z" })}
        actor="shared-screen"
      />,
    );
    expect(screen.queryByTestId("laqatha-tv-count")).toBeNull();
    expect(screen.getByTestId("laqatha-clues")).toBeInTheDocument();
  });

  it("lets an eligible phone on either team grab while clues progress", async () => {
    render(
      <LaqathaGameplayPanel
        runtime={runtime(state({ canClaim: true }), ["mode:claim-laqatha"])}
        actor="participant"
      />,
    );
    expect(screen.getByTestId("laqatha-phone-reward")).toHaveTextContent("4");
    expect(screen.getByText("تنقص مع كل دليل")).toBeInTheDocument();
    await userEvent.click(screen.getByTestId("laqatha-claim"));
    expect(mocks.gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "claim-laqatha",
      payload: {},
    });
  });

  it("gives only the grabber a free-text answer box; teammates see who types, the opponent waits", async () => {
    const { rerender } = render(
      <LaqathaGameplayPanel
        runtime={runtime(
          state({
            phase: "claiming",
            claimOwnerTeamId: "team-a",
            claimOwnerParticipantId: "p-a2",
            canSubmit: true,
            actorTeamId: "team-a",
            deadlineAt: "2026-01-01T00:00:35Z",
          }),
          ["mode:submit-laqatha"],
        )}
        actor="participant"
      />,
    );
    expect(screen.getByTestId("ring-timer")).toHaveTextContent("25");
    await userEvent.type(
      screen.getByTestId("laqatha-answer-input"),
      "الأسد الملك",
    );
    await userEvent.click(screen.getByTestId("laqatha-answer-submit"));
    expect(mocks.gameplayCommand).toHaveBeenLastCalledWith(
      "gameplay-command",
      expect.objectContaining({
        commandType: "submit-laqatha",
        payload: { answer: "الأسد الملك" },
      }),
    );

    // A teammate of the grabber: no input, the grabber named.
    rerender(
      <LaqathaGameplayPanel
        runtime={runtime(
          state({
            phase: "claiming",
            claimOwnerTeamId: "team-a",
            claimOwnerParticipantId: "p-a2",
            canSubmit: false,
            actorTeamId: "team-a",
          }),
        )}
        actor="participant"
      />,
    );
    expect(screen.queryByTestId("laqatha-answer-input")).toBeNull();
    expect(screen.getByTestId("laqatha-answer-locked")).toHaveTextContent(
      "الكتابة عند سارة",
    );

    // The other team: told who grabbed, and that the turn may come back.
    rerender(
      <LaqathaGameplayPanel
        runtime={runtime(
          state({
            phase: "claiming",
            claimOwnerTeamId: "team-a",
            claimOwnerParticipantId: "p-a2",
            actorTeamId: "team-b",
          }),
        )}
        actor="participant"
      />,
    );
    expect(screen.getByTestId("laqatha-phone-wait")).toHaveTextContent(
      "ألفا لقطوها!",
    );
    expect(screen.getByTestId("laqatha-phone-wait")).toHaveTextContent(
      "لو غلطوا يرجع الدور لكم",
    );
  });

  it("tells a team that missed it is out of this movie", () => {
    render(
      <LaqathaGameplayPanel
        runtime={runtime(
          state({
            failedTeamIdsJson: JSON.stringify(["team-a"]),
            actorTeamId: "team-a",
            attemptUsed: true,
          }),
        )}
        actor="participant"
      />,
    );
    expect(screen.getByTestId("laqatha-phone-out")).toHaveTextContent(
      "طلعتوا من هالفيلم",
    );
    expect(screen.getByTestId("laqatha-phone-out")).toHaveTextContent(
      "ترجعون في الفيلم 2",
    );
  });

  it("reveals the movie with the clue it was caught on, and lets the host move on", async () => {
    render(
      <LaqathaGameplayPanel
        runtime={runtime(
          state({
            phase: "resolved",
            revealedClueCount: 2,
            deadlineAt: "2026-01-01T00:00:30Z",
            revealJson: JSON.stringify({
              title: "The Lion King",
              winnerTeamId: "team-a",
              solvedAtClue: 2,
              points: { "team-a": 4, "team-b": 0 },
              failedTeamIds: [],
              clues: [1, 2, 3, 4, 5].map(textClue),
            }),
          }),
          ["mode:advance-laqatha"],
        )}
        actor="controller"
      />,
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent("عرفوه من الدليل 2!");
    expect(screen.getByTestId("laqatha-reveal-title")).toHaveTextContent(
      "The Lion King",
    );
    expect(screen.getByTestId("laqatha-reveal")).toHaveTextContent("+4");
    expect(screen.getByTestId("laqatha-reveal")).toHaveTextContent("دليل 3");
    expect(screen.getByText("جابوها")).toBeInTheDocument();
    await userEvent.click(screen.getByTestId("navigator-next"));
    expect(mocks.gameplayCommand).toHaveBeenLastCalledWith(
      "gameplay-command",
      expect.objectContaining({ commandType: "advance-laqatha" }),
    );
  });

  it("says nobody knew it, with what the team that tried wrote", () => {
    render(
      <LaqathaGameplayPanel
        runtime={runtime(
          state({
            phase: "resolved",
            revealedClueCount: 5,
            revealJson: JSON.stringify({
              title: "The Lion King",
              winnerTeamId: null,
              solvedAtClue: null,
              points: { "team-a": 0, "team-b": 0 },
              failedTeamIds: ["team-a"],
              answers: { "team-a": "Inception", "team-b": null },
              clues: [1, 2, 3, 4, 5].map(textClue),
            }),
          }),
        )}
        actor="shared-screen"
      />,
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent("محد عرفه!");
    expect(screen.getByText("محد أخذ نقاط")).toBeInTheDocument();
    expect(screen.getByText("Inception")).toBeInTheDocument();
    expect(screen.getByText("ما لقطوها")).toBeInTheDocument();
  });

  it("lets the navigator move on from a phone", async () => {
    render(
      <LaqathaGameplayPanel
        runtime={runtime(
          state({
            phase: "resolved",
            actorTeamId: "team-a",
            revealJson: JSON.stringify({
              title: "The Lion King",
              winnerTeamId: "team-a",
              solvedAtClue: 2,
              points: { "team-a": 4, "team-b": 0 },
              failedTeamIds: [],
              clues: [],
            }),
          }),
          ["mode:advance-laqatha"],
        )}
        actor="participant"
      />,
    );
    await userEvent.click(screen.getByTestId("ryo-phone-next"));
    expect(mocks.gameplayCommand).toHaveBeenLastCalledWith(
      "gameplay-command",
      expect.objectContaining({ commandType: "advance-laqatha" }),
    );
  });
});

describe("the revealed film's title", () => {
  it("gets smaller as it gets longer, so the card never cuts it", () => {
    const px = (title: string) =>
      Number(/text-\[(\d+)px\]/.exec(revealTitleSize(title))![1]);
    const sizes = [
      "Jurassic Park",
      "The Shawshank Redemption",
      "Pirates of the Caribbean: The Curse of the Black Pearl",
      "Dr. Strangelove or: How I Learned to Stop Worrying and Love the Bomb",
    ].map(px);
    expect(sizes).toEqual([76, 52, 42, 32]);
  });
});
