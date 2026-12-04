import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CountdownSurfaceProvider } from "@/features/live-game-session/match/components/countdown-presentation";
import { playCountdownCue } from "@/features/live-game-session/match/components/countdown-sound";
import { Top5ResultReveal } from "@/features/live-game-session/match/components/top5-result-reveal";
import type { MatchChallengeResult } from "@/features/live-game-session/match/types";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";

/**
 * Top 5 keeps its truth for the end, so the shared reveal reaches it there:
 * each card, as it turns face up, gets the verdict's motion and cue once.
 */

vi.mock(
  "@/features/live-game-session/match/components/countdown-sound",
  () => ({ playCountdownCue: vi.fn() }),
);

const TEAM_A = "team-a";
const TEAM_B = "team-b";

const ENTRIES = [
  { id: "real-1", label: "حقيقي 1", rank: 1 },
  { id: "real-2", label: "حقيقي 2", rank: 2 },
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

const card = (entryId: string) => screen.getByTestId(`top5-field-${entryId}`);

async function turnOne() {
  await act(async () => {
    vi.advanceTimersByTime(10);
  });
}

describe("Top 5 end reveal", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(playCountdownCue).mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("top-5: each card turning sounds once with its verdict", async () => {
    render(
      <CountdownSurfaceProvider surface="stage">
        <Top5ResultReveal result={result} snapshot={snapshot} stepMs={10} />
      </CountdownSurfaceProvider>,
    );
    // Nothing has turned yet, so nothing sounds and nothing moves.
    expect(playCountdownCue).not.toHaveBeenCalled();
    expect(card("trap-1").className).not.toMatch(/animate-reveal/);

    // A trap turns: the room hears it was wrong and the card shakes.
    await turnOne();
    expect(playCountdownCue).toHaveBeenCalledTimes(1);
    expect(playCountdownCue).toHaveBeenLastCalledWith("answer-wrong");
    expect(card("trap-1").className).toContain("animate-reveal-shake");

    // A real entry turns: a celebration, and the card pops.
    await turnOne();
    expect(playCountdownCue).toHaveBeenCalledTimes(2);
    expect(playCountdownCue).toHaveBeenLastCalledWith("answer-celebrate");
    expect(card("real-2").className).toContain("animate-reveal-pop");

    // The last card turns too, and the finished reveal never sounds again.
    await turnOne();
    await turnOne();
    await turnOne();
    expect(vi.mocked(playCountdownCue).mock.calls).toEqual([
      ["answer-wrong"],
      ["answer-celebrate"],
      ["answer-celebrate"],
    ]);
    expect(card("real-1").className).toContain("animate-reveal-pop");
  });

  it("top-5: a second Top 5 in the Match sounds its cards even when an entry id repeats", async () => {
    const view = render(
      <CountdownSurfaceProvider surface="stage">
        <Top5ResultReveal result={result} snapshot={snapshot} stepMs={10} />
      </CountdownSurfaceProvider>,
    );
    for (let step = 0; step < 4; step += 1) await turnOne();
    expect(playCountdownCue).toHaveBeenCalledTimes(3);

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
      <CountdownSurfaceProvider surface="stage">
        <Top5ResultReveal result={second} snapshot={snapshot} stepMs={10} />
      </CountdownSurfaceProvider>,
    );
    await turnOne();
    expect(playCountdownCue).toHaveBeenCalledTimes(4);
    expect(playCountdownCue).toHaveBeenLastCalledWith("answer-celebrate");
  });

  it("top-5: a preview with no step turns every card silently and still", async () => {
    render(
      <CountdownSurfaceProvider surface="stage">
        <Top5ResultReveal result={result} snapshot={snapshot} stepMs={0} />
      </CountdownSurfaceProvider>,
    );
    for (let step = 0; step < 4; step += 1) {
      await act(async () => {
        vi.advanceTimersByTime(0);
      });
    }
    expect(card("real-1").dataset.revealed).toBe("true");
    expect(playCountdownCue).not.toHaveBeenCalled();
    for (const entry of ENTRIES) {
      expect(card(entry.id).className).not.toMatch(/animate-reveal/);
    }
  });
});
