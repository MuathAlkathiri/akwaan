import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mocks = vi.hoisted(() => ({ gameplayCommand: vi.fn() }));
vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    snapshot: {
      teams: [
        { id: "team-a", name: "ألفا" },
        { id: "team-b", name: "بيتا" },
      ],
    },
    gameplayCommand: mocks.gameplayCommand,
    connection: "connected",
  }),
}));

import { FirstNoteGameplayPanel } from "@/features/live-game-session/components/first-note-gameplay-panel";

const state = (overrides: Record<string, unknown> = {}) => ({
  phase: "auction",
  currentSongIndex: 0,
  songCount: 3,
  contextualClueJson: JSON.stringify({ ar: "أغنية خليجية من التسعينات" }),
  clueLabelJson: JSON.stringify({ ar: "الحقبة" }),
  currentBidSeconds: 9,
  currentBidTeamId: "team-b",
  biddingTeamId: "team-a",
  actorTeamId: "team-a",
  canBid: true,
  canPass: true,
  canAnswer: false,
  ...overrides,
});
const runtime = (modeState: Record<string, unknown>, actions: string[] = []) =>
  ({
    runtimeId: "runtime",
    sessionId: "session",
    revision: 3,
    status: "round-active",
    mode: { key: "first-note", version: 1, stateSchemaVersion: 1 },
    modeState,
    activeRound: { id: "round", status: "active" },
    availableActions: actions,
    completedRounds: [],
    transitions: [],
    serverTimestamp: "2026-01-01T00:00:00Z",
  }) as never;

beforeEach(() => mocks.gameplayCommand.mockReset());

describe("من أول نغمة", () => {
  it("shows the one clue, current bid, only-legal second choices, and pass", async () => {
    render(
      <FirstNoteGameplayPanel
        runtime={runtime(state(), [
          "mode:submit-first-note-bid",
          "mode:pass-first-note-bid",
        ])}
        actor="participant"
      />,
    );
    // The other team's standing bid, and the question.
    expect(screen.getByTestId("first-note-phone-strip")).toHaveTextContent(
      "بيتا",
    );
    expect(screen.getByTestId("first-note-phone-strip")).toHaveTextContent(
      "9 ثواني",
    );
    expect(screen.getByTestId("first-note-phone-bid")).toHaveTextContent(
      "من كم ثانية تعرفونها؟",
    );
    // The floor is 9, so the phone offers 1..8 and nothing at or above it.
    expect(screen.getByTestId("first-note-bid-slider")).toHaveAttribute(
      "max",
      "8",
    );
    await userEvent.click(screen.getByTestId("first-note-submit-bid"));
    expect(mocks.gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round",
      commandType: "submit-first-note-bid",
      payload: { seconds: 8 },
    });
  });

  it("passes with its own command, in its own decision window", async () => {
    // Deliberately a fresh render: once a bid is in flight the phone blocks a
    // second command for that window, so passing straight after bidding is not
    // something the controller allows any more.
    render(
      <FirstNoteGameplayPanel
        runtime={runtime(state(), [
          "mode:submit-first-note-bid",
          "mode:pass-first-note-bid",
        ])}
        actor="participant"
      />,
    );
    await userEvent.click(screen.getByTestId("first-note-pass"));
    expect(mocks.gameplayCommand).toHaveBeenLastCalledWith(
      "gameplay-command",
      expect.objectContaining({ commandType: "pass-first-note-bid" }),
    );
  });

  it("preloads current public audio on the shared auction surface only", () => {
    render(
      <FirstNoteGameplayPanel
        runtime={runtime(
          state({
            audioJson: JSON.stringify({
              type: "audio",
              assets: [{ url: "https://cdn/song.mp3" }],
            }),
          }),
        )}
        actor="shared-screen"
      />,
    );
    expect(screen.getByTestId("first-note-audio-preload")).toHaveAttribute(
      "preload",
      "auto",
    );
  });

  it("locks a waiting phone after its accepted bid", () => {
    render(
      <FirstNoteGameplayPanel
        runtime={runtime(
          state({ biddingTeamId: "team-b", canBid: false, canPass: false }),
        )}
        actor="participant"
      />,
    );
    expect(screen.queryByTestId("first-note-bid-input")).toBeNull();
    // The waiting panel is what proves the phone is locked; it names the team
    // holding the bid rather than "the other team", which named nobody.
    expect(
      screen.getByTestId("first-note-auction-waiting"),
    ).toBeInTheDocument();
  });

  it("gives only the answer owner free text while phones receive no audio", async () => {
    render(
      <FirstNoteGameplayPanel
        runtime={runtime(
          state({
            phase: "answering",
            answerOwnerTeamId: "team-a",
            finalBidSeconds: 3,
            canAnswer: true,
          }),
          ["mode:submit-first-note-answer"],
        )}
        actor="participant"
      />,
    );
    expect(screen.queryByTestId("first-note-audio")).toBeNull();
    await userEvent.type(
      screen.getByTestId("first-note-answer-input"),
      "الأماكن",
    );
    await userEvent.click(screen.getByTestId("first-note-submit-answer"));
    expect(mocks.gameplayCommand).toHaveBeenLastCalledWith(
      "gameplay-command",
      expect.objectContaining({ payload: { answer: "الأماكن" } }),
    );
  });

  it("plays the authoritative duration only on the shared screen and keeps it for steal", () => {
    const { rerender } = render(
      <FirstNoteGameplayPanel
        runtime={runtime(
          state({
            phase: "answering",
            answerOwnerTeamId: "team-a",
            finalBidSeconds: 3,
            audioJson: JSON.stringify({
              type: "audio",
              assets: [{ url: "https://cdn/song.mp3" }],
            }),
          }),
        )}
        actor="shared-screen"
      />,
    );
    expect(screen.getByTestId("first-note-audio")).toHaveAttribute(
      "data-clip-seconds",
      "3",
    );
    rerender(
      <FirstNoteGameplayPanel
        runtime={runtime(
          state({
            phase: "steal",
            answerOwnerTeamId: "team-b",
            finalBidSeconds: 3,
            wrongAnswerJson: JSON.stringify({
              teamId: "team-a",
              answer: "ابعتذر",
            }),
            audioJson: JSON.stringify({
              type: "audio",
              assets: [{ url: "https://cdn/song.mp3" }],
            }),
          }),
        )}
        actor="shared-screen"
      />,
    );
    // The steal plays the stealing team's own seconds, when it has them.
    expect(screen.getByTestId("first-note-audio")).toHaveAttribute(
      "data-clip-seconds",
      "3",
    );
    expect(screen.getByTestId("first-note-tv")).toHaveTextContent(
      "غلط! فرصة سرقة",
    );
  });

  it("shows the room the clue, the standing bid and every bid so far", () => {
    render(
      <FirstNoteGameplayPanel
        runtime={runtime(
          state({
            bidHistoryJson: JSON.stringify([
              { teamId: "team-a", seconds: 12 },
              { teamId: "team-b", seconds: 9 },
            ]),
          }),
        )}
        actor="shared-screen"
      />,
    );
    expect(screen.getByTestId("first-note-tv")).toHaveTextContent(
      "من كم ثانية تعرفونها؟",
    );
    expect(screen.getByTestId("first-note-clue")).toHaveTextContent(
      "أغنية خليجية من التسعينات",
    );
    expect(screen.getByTestId("first-note-standing-bid")).toHaveTextContent(
      "9 ثواني",
    );
    expect(screen.getByTestId("first-note-bid-center")).toHaveTextContent(
      "لو صح 7 نقاط",
    );
    const chips = screen.getByTestId("first-note-bid-chips");
    expect(chips.querySelectorAll("li")).toHaveLength(2);
    expect(
      chips.querySelector('[data-standing="true"]'),
    ).toHaveTextContent("9");
  });

  it("reveals a song result and renders the three-song recap totals", () => {
    const { rerender } = render(
      <FirstNoteGameplayPanel
        runtime={runtime(
          state({
            phase: "resolved",
            revealJson: JSON.stringify({
              title: "الأماكن",
              finalBidSeconds: 3,
              auctionTeamId: "team-a",
              winnerTeamId: "team-a",
              stolen: false,
              points: { "team-a": 3, "team-b": 0 },
            }),
          }),
        )}
        actor="shared-screen"
      />,
    );
    expect(screen.getByTestId("first-note-reveal-center")).toHaveTextContent(
      "الأماكن",
    );
    expect(screen.getByTestId("first-note-tv")).toHaveTextContent("عرفوها!");
    expect(screen.getByTestId("first-note-reveal-winner")).toHaveTextContent(
      "ألفا",
    );
    // A steal names itself.
    rerender(
      <FirstNoteGameplayPanel
        runtime={runtime(
          state({
            phase: "resolved",
            revealJson: JSON.stringify({
              title: "الأماكن",
              finalBidSeconds: 3,
              auctionTeamId: "team-a",
              winnerTeamId: "team-b",
              stolen: true,
              points: { "team-a": 0, "team-b": 13 },
              answers: { "team-a": "يا طيب القلب", "team-b": "الأماكن" },
            }),
          }),
        )}
        actor="shared-screen"
      />,
    );
    expect(screen.getByTestId("first-note-tv")).toHaveTextContent("سرقوها!");
    expect(screen.getByTestId("first-note-tv")).toHaveTextContent(
      "قالوا يا طيب القلب",
    );
  });

  it("lets the navigator's phone move the room on after a reveal", async () => {
    render(
      <FirstNoteGameplayPanel
        runtime={runtime(
          state({
            phase: "resolved",
            revealJson: JSON.stringify({
              title: "الأماكن",
              finalBidSeconds: 3,
              auctionTeamId: "team-a",
              winnerTeamId: null,
              stolen: false,
              points: { "team-a": 0, "team-b": 0 },
            }),
          }),
          ["mode:advance-first-note"],
        )}
        actor="participant"
      />,
    );
    await userEvent.click(screen.getByTestId("ryo-phone-next"));
    expect(mocks.gameplayCommand).toHaveBeenLastCalledWith("gameplay-command", {
      roundId: "round",
      commandType: "advance-first-note",
      payload: {},
    });
  });
});
