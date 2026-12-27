import { cleanup, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BombResultRecap } from "@/features/live-game-session/match/components/bomb-result-recap";
import { ChallengeResultActionContext } from "@/features/live-game-session/match/components/challenge-result-action";
import { NextPickerHighlight } from "@/features/live-game-session/match/components/next-picker-highlight";
import { DeciderSlotContext } from "@/features/live-game-session/match/components/stage/decider-highlight";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";
import type { MatchChallengeResult } from "@/features/live-game-session/match/types";

const A = "team-a";
const B = "team-b";

function snapshotWith(unified: Record<string, unknown> = {}): LiveSessionSnapshot {
  return {
    teams: [
      { id: A, name: "أسود الشمال", active: true },
      { id: B, name: "صقور الرياض", active: true },
    ],
    participants: [
      { id: "p-b1", displayName: "معاذ", teamId: B, avatarKey: "star" },
    ],
    match: {
      standings: [
        { teamId: A, name: "أسود الشمال", signedTotal: 2, displayTotal: 2 },
        { teamId: B, name: "صقور الرياض", signedTotal: 5, displayTotal: 5 },
      ],
      unified: {
        board: { positions: [], completedPositionCount: 3, totalPositionCount: 12 },
        ...unified,
      },
    },
  } as unknown as LiveSessionSnapshot;
}

function bomb(count: number, winnerTeamId: string | null): MatchChallengeResult {
  return {
    id: `r-${count}`,
    winnerTeamId,
    tie: winnerTeamId === null,
    matchPoints: [
      { teamId: A, points: winnerTeamId === A ? 1 : 0 },
      { teamId: B, points: winnerTeamId === B ? 1 : 0 },
    ],
    details: {
      items: Array.from({ length: count }, (_unused, index) => ({
        teamId: index % 2 ? B : A,
        prompt: "س",
        submittedAnswer: "ج",
        correctAnswer: `جواب ${index + 1}`,
        outcome: index === count - 1 ? "timeout" : "correct",
      })),
    },
  } as unknown as MatchChallengeResult;
}

const show = (result: MatchChallengeResult) =>
  render(
    <ChallengeResultActionContext.Provider value={{ label: "التحدي الجاي" }}>
      <BombResultRecap result={result} snapshot={snapshotWith()} sound={false} />
    </ChallengeResultActionContext.Provider>,
  );

describe("the shared challenge result", () => {
  it("says who won, the Match point, the new score and the way on", () => {
    show(bomb(5, B));
    expect(screen.getByTestId("challenge-result-winner")).toHaveTextContent(
      "كفو يا صقور الرياض!",
    );
    expect(screen.getByTestId("challenge-match-point")).toHaveTextContent(
      "ومعه نقطة في المباراة",
    );
    expect(screen.getByTestId("challenge-result-match-score")).toHaveTextContent(
      /2\s*–\s*5/,
    );
    expect(screen.getByTestId("challenge-result-continue")).toHaveTextContent(
      "التحدي الجاي",
    );
  });

  it("states a tie without a winner or a point", () => {
    show(bomb(5, null));
    expect(screen.getByTestId("challenge-result-winner")).toHaveTextContent("تعادل!");
    expect(screen.getByTestId("challenge-match-point")).toHaveTextContent(
      "ما فيه نقطة",
    );
  });

  it("draws the gold line under the winner's name, or under the tie", () => {
    const line = (word: string) => {
      const mark = screen
        .getByTestId("challenge-result-winner")
        .querySelector("svg")!.parentElement!;
      expect(mark.textContent).toBe(word);
    };
    const { unmount } = show(bomb(5, B));
    line("صقور الرياض!");
    unmount();
    show(bomb(5, null));
    line("تعادل!");
  });

  it("lets the confetti land scattered, never in one line along the top", () => {
    const { container } = show(bomb(5, B));
    const pieces = Array.from(container.querySelectorAll<HTMLElement>("i[style]"));
    expect(pieces).toHaveLength(9);
    expect(new Set(pieces.map((piece) => piece.style.top)).size).toBeGreaterThan(3);
    // Between the sides' edges and clear of the podiums at the foot.
    for (const piece of pieces) expect(parseFloat(piece.style.top)).toBeLessThan(45);
  });

  it("keeps a long challenge on one screen: two columns, then the latest sixteen", () => {
    const { unmount } = show(bomb(15, B));
    const rows = () =>
      within(screen.getByTestId("challenge-result-rows")).getAllByRole("listitem");
    expect(rows()).toHaveLength(15);
    expect(screen.getByTestId("challenge-result-rows").dataset.long).toBe("true");
    expect(screen.queryByTestId("challenge-result-earlier")).toBeNull();
    unmount();
    show(bomb(20, B));
    expect(rows()).toHaveLength(16);
    expect(rows()[0]).toHaveTextContent("جواب 5");
    expect(screen.getByTestId("challenge-result-earlier")).toHaveTextContent("4");
    cleanup();
    // The longest القنبلة.
    show(bomb(30, B));
    expect(rows()).toHaveLength(16);
    expect(rows().at(-1)).toHaveTextContent("جواب 30");
    expect(screen.getByTestId("challenge-result-earlier")).toHaveTextContent("14");
  });
});

describe("the decider highlight", () => {
  const highlight = (unified: Record<string, unknown>, slot = true) => {
    const place = document.body.appendChild(document.createElement("div"));
    render(
      <DeciderSlotContext.Provider value={slot ? place : null}>
        <NextPickerHighlight snapshot={snapshotWith(unified)} />
      </DeciderSlotContext.Provider>,
    );
    return screen.queryByTestId("decider-highlight");
  };
  const picker = { participantId: "p-b1", teamId: B, isCaptain: true };

  it("names the player with their character, in their team's colour", () => {
    const node = highlight({ picker });
    expect(node).toHaveTextContent("اختيار التحدي الجاي عند معاذ");
    expect(node?.dataset.teamSlot).toBe("2");
    expect(within(node!).getByTestId("player-avatar")).toBeTruthy();
  });

  it("stands the team there when nobody on it is connected", () => {
    const node = highlight({ picker: null, pickingTeamId: A });
    expect(node).toHaveTextContent("عند أسود الشمال");
    expect(within(node!).queryByTestId("player-avatar")).toBeNull();
  });

  it("is gone with the last challenge, without a name, and where no strip is lent", () => {
    expect(
      highlight({
        picker,
        board: { positions: [], completedPositionCount: 12, totalPositionCount: 12 },
      }),
    ).toBeNull();
    expect(highlight({})).toBeNull();
    expect(highlight({ picker }, false)).toBeNull();
  });
});
