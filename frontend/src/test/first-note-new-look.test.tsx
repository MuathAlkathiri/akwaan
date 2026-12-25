import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { FirstNoteGameplayPanel } from "@/features/live-game-session/components/first-note-gameplay-panel";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * «من أول نغمة» in the new look: the clue the room kept missing now has its own
 * plate on every screen, and nothing on any screen gives the song away early.
 */

const SONG = "على البال";
const TEAMS = [
  { id: "team-a", name: "الفريق الأول", active: true },
  { id: "team-b", name: "الفريق الثاني", active: true },
];

type State = Record<string, unknown>;
const base = (over: State = {}): State => ({
  phase: "auction",
  currentSongIndex: 1,
  songCount: 3,
  contextualClueJson: JSON.stringify({ ar: "عبدالمجيد عبدالله" }),
  clueLabelJson: JSON.stringify({ ar: "الفنان" }),
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  biddingTeamId: "team-a",
  bidHistoryJson: "[]",
  clipPlaySequence: 0,
  audioJson: JSON.stringify({
    type: "audio",
    // What an author wrote on the file must not reach the page either.
    assets: [{ url: "/uploads/clip-1.mp3", altText: SONG }],
  }),
  ...over,
});
const BIDS = JSON.stringify([
  { teamId: "team-a", seconds: 9 },
  { teamId: "team-b", seconds: 4 },
]);
const answering = (over: State = {}) =>
  base({
    phase: "answering",
    currentBidSeconds: 4,
    currentBidTeamId: "team-b",
    bidHistoryJson: BIDS,
    answerOwnerTeamId: "team-b",
    finalBidSeconds: 4,
    clipPlaySequence: 2,
    ...over,
  });
const steal = (over: State = {}) =>
  answering({
    phase: "steal",
    answerOwnerTeamId: "team-a",
    stealSeconds: 9,
    wrongAnswerJson: JSON.stringify({ teamId: "team-b", answer: "ابعتذر" }),
    ...over,
  });

const tree = (state: State, actor: "shared-screen" | "participant") => (
  <LiveSessionContext.Provider
    value={
      {
        snapshot: {
          sessionId: "s",
          revision: 1,
          serverTimestamp: "2026-01-01T00:00:10.000Z",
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
          availableActions: [
            "mode:submit-first-note-bid",
            "mode:pass-first-note-bid",
            "mode:submit-first-note-answer",
            "mode:play-first-note-clip",
          ],
          activeRound: { id: "round", sequence: 1, status: "active" },
          modeState: state,
        } as unknown as GameplayRuntimeSnapshot
      }
      actor={actor}
    />
  </LiveSessionContext.Provider>
);

const PHASES: Array<[string, (over?: State) => State]> = [
  ["auction", base],
  ["answering", answering],
  ["steal", steal],
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("no song title in the page before the reveal", () => {
  it.each(PHASES)("%s, on the room's screen and on both phones", (_n, make) => {
    // Even a reveal that arrived early stays out of the page.
    const early = { revealJson: JSON.stringify({ title: SONG }) };
    for (const [actor, own] of [
      ["shared-screen", {}],
      ["participant", { actorTeamId: "team-a", canBid: true, canAnswer: true }],
      ["participant", { actorTeamId: "team-b" }],
    ] as const) {
      const { unmount } = render(tree(make({ ...early, ...own }), actor));
      expect(document.documentElement.innerHTML).not.toContain(SONG);
      unmount();
    }
  });
});

describe("a reload in the middle lands on the current step", () => {
  it("opens on the steal, silent, with the clue in its place", () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue(undefined);
    render(tree(steal(), "shared-screen"));
    const tv = screen.getByTestId("first-note-tv");
    expect(tv).toHaveAttribute("data-phase", "steal");
    expect(tv).toHaveAttribute("data-clue-moment", "false");
    expect(screen.getByTestId("first-note-bars")).toHaveAttribute(
      "data-filled",
      "9",
    );
    expect(play).not.toHaveBeenCalled();
  });

  it("does not stage the clue again in an auction already open", () => {
    render(tree(base(), "shared-screen"));
    expect(screen.getByTestId("first-note-tv")).toHaveAttribute(
      "data-clue-moment",
      "false",
    );
    expect(screen.getByTestId("first-note-tv")).not.toHaveTextContent(
      "انتبهوا للتلميح!",
    );
  });
});

describe("the clue", () => {
  it("has its moment when a song begins, over an auction that is open", () => {
    const { rerender } = render(tree(base(), "shared-screen"));
    rerender(tree(base({ currentSongIndex: 2 }), "shared-screen"));
    const tv = screen.getByTestId("first-note-tv");
    expect(tv).toHaveAttribute("data-clue-moment", "true");
    expect(tv).toHaveTextContent("انتبهوا للتلميح!");
    // The auction is under it, not after it.
    expect(tv).toHaveAttribute("data-phase", "auction");
    expect(screen.getByTestId("first-note-standing-bid")).toBeInTheDocument();
    // A bid that comes early ends it.
    rerender(
      tree(
        base({
          currentSongIndex: 2,
          currentBidSeconds: 9,
          currentBidTeamId: "team-a",
          biddingTeamId: "team-b",
          bidHistoryJson: JSON.stringify([{ teamId: "team-a", seconds: 9 }]),
        }),
        "shared-screen",
      ),
    );
    expect(tv).toHaveAttribute("data-clue-moment", "false");
  });

  it("stays on the room's screen from the auction to the steal", () => {
    for (const [, make] of PHASES) {
      const { unmount } = render(tree(make(), "shared-screen"));
      expect(screen.getByTestId("first-note-clue")).toHaveTextContent(
        "الفنانعبدالمجيد عبدالله",
      );
      unmount();
    }
  });

  it("stays on both phones too", () => {
    for (const [, make] of PHASES)
      for (const own of [
        { actorTeamId: "team-a", canBid: true, canAnswer: true },
        { actorTeamId: "team-b" },
      ]) {
        const { unmount } = render(tree(make(own), "participant"));
        expect(screen.getByTestId("first-note-clue")).toHaveTextContent(
          "عبدالمجيد عبدالله",
        );
        unmount();
      }
  });
});

describe("one counter", () => {
  it("shows the same seconds in the same shape on the screen and the phones", () => {
    render(tree(answering(), "shared-screen"));
    const tv = screen.getByTestId("first-note-counter");
    expect(tv).toHaveTextContent("4 ثواني");
    const bars = (root: HTMLElement) =>
      [...within(root).getByTestId("first-note-bars").children].map((bar) => [
        (bar as HTMLElement).style.height,
        bar.getAttribute("data-bought"),
      ]);
    const shown = bars(tv);
    expect(shown).toHaveLength(15);
    render(tree(answering({ actorTeamId: "team-a" }), "participant"));
    const phone = screen.getAllByTestId("first-note-counter")[1]!;
    expect(phone).toHaveTextContent("4 ثواني");
    expect(bars(phone)).toEqual(shown);
  });
});
