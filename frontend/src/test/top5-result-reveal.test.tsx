import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Top5ResultReveal } from "@/features/live-game-session/match/components/top5-result-reveal";
import type { MatchChallengeResult } from "@/features/live-game-session/match/types";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";

/**
 * Top 5 keeps its truth for the end: each card, as it turns face up, gets its
 * verdict's motion and sound once, with its figure and the line about whose
 * it is; then the result, with the winner's cheer.
 */

const sounds = vi.hoisted(() => ({ play: vi.fn() }));
vi.mock(
  "@/features/live-game-session/match/components/stage/play-sound",
  () => ({ usePlaySound: () => sounds.play }),
);

const TEAM_A = "team-a";
const TEAM_B = "team-b";

const ENTRIES = [
  { id: "real-1", label: "حقيقي 1", rank: 1, valueLabel: "140 هدف" },
  { id: "real-2", label: "حقيقي 2", rank: 2, valueLabel: "129 هدف" },
  { id: "trap-1", label: "فخ 1", rank: null },
];

/** Deal order: a trap, then two real entries. */
const OWNERSHIP = [
  { entryId: "trap-1", ownerTeamId: TEAM_A, actingTeamId: TEAM_A, turn: 0 },
  { entryId: "real-2", ownerTeamId: TEAM_B, actingTeamId: TEAM_A, turn: 1 },
  { entryId: "real-1", ownerTeamId: TEAM_A, actingTeamId: TEAM_A, turn: 2 },
];

const result = {
  id: "result-1",
  challengeKey: "top-5",
  winnerTeamId: TEAM_A,
  tie: false,
  details: {
    entries: ENTRIES,
    ownership: OWNERSHIP,
    top5Counts: { [TEAM_A]: 1, [TEAM_B]: 1 },
    trapCounts: { [TEAM_A]: 1, [TEAM_B]: 0 },
    revealOrder: ["real-1", "real-2", "trap-1"],
    winnerTeamId: TEAM_A,
  },
} as unknown as MatchChallengeResult;

const snapshot = {
  teams: [
    { id: TEAM_A, name: "أسود الشمال", active: true },
    { id: TEAM_B, name: "صقور الرياض", active: true },
  ],
} as unknown as LiveSessionSnapshot;

const STEP = 1000;

const card = (entryId: string) => screen.getByTestId(`top5-field-${entryId}`);

describe("Top 5 end reveal", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sounds.play.mockClear();
    turns = 0;
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  /**
   * One card turns, and its stamp lands. Steps are a second apart and the
   * stamp lands 450 ms into one, so the clock is kept half a second past
   * each turn.
   */
  let turns = 0;
  async function turnOne() {
    await act(async () => {
      vi.advanceTimersByTime(turns === 0 ? STEP : STEP - 500);
    });
    await act(async () => {
      vi.advanceTimersByTime(500);
    });
    turns += 1;
  }

  it("top-5: each card turning sounds once with its verdict, then the win", async () => {
    render(<Top5ResultReveal result={result} snapshot={snapshot} stepMs={STEP} />);
    // Nothing has turned yet, so nothing sounds.
    expect(sounds.play).not.toHaveBeenCalled();
    expect(card("trap-1").dataset.revealed).toBe("false");

    // A trap turns: the room hears it was wrong and the card shakes.
    await turnOne();
    expect(sounds.play).toHaveBeenLastCalledWith("wrong");
    expect(card("trap-1").className).toContain("animate-reveal-shake");

    // A real entry turns.
    await turnOne();
    expect(sounds.play).toHaveBeenLastCalledWith("right");
    expect(card("real-2").dataset.inTop5).toBe("true");

    await turnOne();
    // One step past the last card: the result, and the winner's cheer.
    await turnOne();
    expect(sounds.play.mock.calls).toEqual([
      ["wrong"],
      ["right"],
      ["right"],
      ["win"],
    ]);
    expect(screen.getByTestId("top5-winner")).toHaveTextContent(
      "كفو يا أسود الشمال!",
    );
  });

  it("top-5: shows the figure and says whose card it is and how it got there", async () => {
    render(<Top5ResultReveal result={result} snapshot={snapshot} stepMs={STEP} />);
    await turnOne();
    // A kept trap: no figure on the card when the record has none.
    expect(screen.getByTestId("top5-reveal-card")).toHaveTextContent("فخ 1");
    expect(screen.queryByTestId("top5-card-value")).toBeNull();
    expect(screen.getByTestId("top5-reveal-verdict")).toHaveTextContent(
      "برا أفضل 5!",
    );
    expect(screen.getByTestId("top5-reveal-sentence")).toHaveTextContent(
      "أسود الشمال احتفظوا فيها وطلعت فخ!",
    );
    // Slipped by team A onto team B, and it was real.
    await turnOne();
    expect(screen.getByTestId("top5-card-value")).toHaveTextContent("129 هدف");
    expect(screen.getByTestId("top5-reveal-verdict")).toHaveTextContent(
      "من أفضل 5، المركز 2",
    );
    expect(screen.getByTestId("top5-reveal-sentence")).toHaveTextContent(
      "أسود الشمال دسّوها على صقور الرياض وطلعت صح!",
    );
    expect(screen.getByTestId("top5-reveal-step")).toHaveTextContent(
      "نكشف 2 من 3",
    );
    expect(card("real-2")).toHaveTextContent("مدسوسة");
  });

  it("top-5: a trap slipped onto the other team is the slipper's win", async () => {
    const trapGiven = {
      ...result,
      details: {
        ...result.details,
        ownership: [
          { entryId: "trap-1", ownerTeamId: TEAM_B, actingTeamId: TEAM_A, turn: 0 },
        ],
      },
    } as unknown as MatchChallengeResult;
    render(<Top5ResultReveal result={trapGiven} snapshot={snapshot} stepMs={STEP} />);
    await turnOne();
    expect(screen.getByTestId("top5-reveal-sentence")).toHaveTextContent(
      "أسود الشمال دسّوها عليهم!",
    );
  });

  it("top-5: a second Top 5 in the Match sounds its cards even when an entry id repeats", async () => {
    const view = render(
      <Top5ResultReveal result={result} snapshot={snapshot} stepMs={STEP} />,
    );
    for (let step = 0; step < 4; step += 1) await turnOne();
    expect(sounds.play).toHaveBeenCalledTimes(4);

    // The next Top 5 deals first the very entry id the last one ended on.
    const second = {
      ...result,
      id: "result-2",
      details: {
        ...result.details,
        ownership: [
          { entryId: "real-1", ownerTeamId: TEAM_B, actingTeamId: TEAM_B },
        ],
      },
    } as unknown as MatchChallengeResult;
    view.rerender(
      <Top5ResultReveal result={second} snapshot={snapshot} stepMs={STEP} />,
    );
    turns = 0;
    await turnOne();
    expect(sounds.play).toHaveBeenCalledTimes(5);
    expect(sounds.play).toHaveBeenLastCalledWith("right");
  });

  it("top-5: a preview with no step goes straight to the result, silently", async () => {
    render(
      <Top5ResultReveal
        result={result}
        snapshot={snapshot}
        stepMs={0}
        sound={false}
      />,
    );
    for (let step = 0; step < 5; step += 1) {
      await act(async () => {
        vi.advanceTimersByTime(0);
      });
    }
    expect(screen.getByTestId("top5-result-reveal").dataset.phase).toBe(
      "result",
    );
    expect(sounds.play).not.toHaveBeenCalled();
    // Where each of the real five ended up.
    expect(screen.getByTestId("top5-result-rank-1")).toHaveTextContent(
      "حقيقي 1",
    );
  });
});
