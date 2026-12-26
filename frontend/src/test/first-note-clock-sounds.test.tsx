import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { FirstNoteGameplayPanel } from "@/features/live-game-session/components/first-note-gameplay-panel";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/** The minute's sounds and words on the room's screen. */

const play = vi.hoisted(() => vi.fn());
vi.mock(
  "@/features/live-game-session/match/components/stage/play-sound",
  () => ({ usePlaySound: () => play }),
);

const TEAMS = [
  { id: "team-a", name: "الفريق الأول", active: true },
  { id: "team-b", name: "الفريق الثاني", active: true },
];
type State = Record<string, unknown>;
const answering = (over: State = {}): State => ({
  phase: "answering",
  currentSongIndex: 1,
  songCount: 3,
  contextualClueJson: JSON.stringify({ ar: "عبدالمجيد عبدالله" }),
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  bidHistoryJson: JSON.stringify([
    { teamId: "team-a", seconds: 9 },
    { teamId: "team-b", seconds: 4 },
  ]),
  answerOwnerTeamId: "team-b",
  finalBidSeconds: 4,
  clipPlaySequence: 1,
  answerSeconds: 60,
  answerDeadlineAt: "2026-01-01T00:01:00.000Z",
  ...over,
});
const steal = (over: State = {}) =>
  answering({
    phase: "steal",
    answerOwnerTeamId: "team-a",
    stealSeconds: 9,
    answerDeadlineAt: null,
    wrongAnswerJson: "null",
    ...over,
  });
const resolved = (answers: Record<string, string | null>) =>
  answering({
    phase: "resolved",
    answerOwnerTeamId: "team-a",
    answerDeadlineAt: null,
    revealJson: JSON.stringify({
      title: "على البال",
      finalBidSeconds: 4,
      auctionTeamId: "team-a",
      winnerTeamId: null,
      stolen: true,
      points: { "team-a": 0, "team-b": 0 },
      answers,
    }),
  });

const tree = (
  state: State,
  serverTimestamp: string,
  actor: "shared-screen" | "participant" = "shared-screen",
) => (
  <LiveSessionContext.Provider
    value={
      {
        snapshot: {
          sessionId: "s",
          revision: 1,
          serverTimestamp,
          teams: TEAMS,
          participants: [],
          availableActions: [],
        },
        connection: "connected",
        gameplayCommand: vi.fn(),
        resync: vi.fn(),
      } as never
    }
  >
    <FirstNoteGameplayPanel
      runtime={
        {
          runtimeId: "r",
          sessionId: "s",
          mode: { key: "first-note", version: 1 },
          status: "round-active",
          revision: 1,
          availableActions: [],
          activeRound: { id: "round", sequence: 1, status: "active" },
          modeState: state,
        } as unknown as GameplayRuntimeSnapshot
      }
      actor={actor}
    />
  </LiveSessionContext.Provider>
);
const at = (seconds: number) =>
  `2026-01-01T00:00:${String(seconds).padStart(2, "0")}.000Z`;

beforeEach(() => play.mockClear());

describe("«من أول نغمة»'s minute, heard and read on the big screen", () => {
  it("ticks through the last five seconds only", () => {
    const { rerender } = render(tree(answering(), at(50)));
    rerender(tree(answering(), at(54)));
    expect(play).not.toHaveBeenCalled();
    rerender(tree(answering(), at(55)));
    rerender(tree(answering(), at(56)));
    expect(play.mock.calls.map(([name]) => name)).toEqual(["tick", "tick"]);
  });

  it("sounds the time-up when the owner's minute runs out, and says so", () => {
    const { rerender } = render(tree(answering(), at(59)));
    rerender(tree(steal(), at(60 - 1)));
    expect(play).toHaveBeenCalledWith("timeup");
    expect(play).not.toHaveBeenCalledWith("wrong");
    const tv = screen.getByTestId("first-note-tv");
    expect(tv).toHaveTextContent("خلص الوقت! فرصة سرقة");
    expect(tv).not.toHaveTextContent("غلط!");
  });

  it("sounds the time-up when the steal runs out, and nobody «انسحبوا»", () => {
    const { rerender } = render(tree(steal(), at(30)));
    rerender(tree(resolved({ "team-a": null, "team-b": "ابعتذر" }), at(31)));
    expect(play).toHaveBeenCalledWith("timeup");
    const tv = screen.getByTestId("first-note-tv");
    expect(tv).toHaveTextContent("خلص وقتهم");
    expect(tv).not.toHaveTextContent("انسحبوا");
  });

  it("keeps the wrong sound for an answer that was wrong", () => {
    const { rerender } = render(tree(answering(), at(30)));
    rerender(
      tree(
        steal({
          wrongAnswerJson: JSON.stringify({
            teamId: "team-b",
            answer: "ابعتذر",
          }),
        }),
        at(31),
      ),
    );
    expect(play).toHaveBeenCalledWith("wrong");
    expect(play).not.toHaveBeenCalledWith("timeup");
  });

  it("asks a phone for no sound at all", () => {
    const { rerender } = render(tree(answering(), at(54), "participant"));
    rerender(tree(answering(), at(56), "participant"));
    rerender(tree(steal(), at(58), "participant"));
    expect(play).not.toHaveBeenCalled();
  });
});
