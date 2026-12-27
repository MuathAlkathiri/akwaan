import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BombResultRecap } from "@/features/live-game-session/match/components/bomb-result-recap";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";
import type { MatchChallengeResult } from "@/features/live-game-session/match/types";

/** القنبلة is won by time, so its result shows time and not a count. */
const snapshot = {
  teams: [
    { id: "a", name: "أسود الشمال" },
    { id: "b", name: "صقور الرياض" },
  ],
  participants: [],
} as unknown as LiveSessionSnapshot;

const items = (last: "correct" | "timeout") => [
  { teamId: "b", prompt: "س", submittedAnswer: "ج", correctAnswer: "أنفيلد", outcome: "correct" },
  { teamId: "a", prompt: "س", submittedAnswer: null, correctAnswer: "طوكيو", outcome: "skipped" },
  { teamId: "a", prompt: "س", submittedAnswer: null, correctAnswer: "ناروتو", outcome: last },
];

const show = (winnerTeamId: string | null, details: Record<string, unknown>) =>
  render(
    <BombResultRecap
      result={
        { id: "r", winnerTeamId, tie: winnerTeamId === null, details } as unknown as MatchChallengeResult
      }
      snapshot={snapshot}
      sound={false}
    />,
  );
const boom = (left: number) =>
  show("b", {
    endedBy: "clock-expired",
    remainingMsByTeam: { a: 0, b: left },
    items: items("timeout"),
  });
const ranOut = (winner: string | null, a: number, b: number) =>
  show(winner, {
    endedBy: "items-completed",
    remainingMsByTeam: { a, b },
    items: items("correct"),
  });

describe("the bomb went off", () => {
  it("says what the winner had left, and draws the explosion on the other", () => {
    boom(12_300);
    expect(screen.getByTestId("bomb-time-2")).toHaveTextContent(
      "باقي لهم 13 ثانية",
    );
    const lost = screen.getByTestId("bomb-time-1");
    expect(within(lost).getByTestId("bomb-result-boom")).toBeInTheDocument();
    expect(lost.textContent).not.toMatch(/\d/);
    expect(document.body.textContent).not.toContain("إجابات صحيحة");
    expect(document.body.textContent).not.toContain("وقتهم أعلى");
  });

  it.each([
    [900, "باقي لهم ثانية"],
    [2_000, "باقي لهم ثانيتين"],
    [2_001, "باقي لهم 3 ثواني"],
    [10_000, "باقي لهم 10 ثواني"],
    [10_001, "باقي لهم 11 ثانية"],
  ])("counts %i ms the way it is said", (left, said) => {
    boom(left);
    expect(screen.getByTestId("bomb-time-2").textContent!.replace(/\s+/g, " ").trim()).toBe(said);
  });
});

describe("the bomb went off on a question that had only just appeared", () => {
  it("lists no such question, and still says where it went off", () => {
    show("b", {
      endedBy: "clock-expired",
      remainingMsByTeam: { a: 0, b: 9_000 },
      items: items("correct"),
    });
    expect(screen.getAllByTestId(/^bomb-result-item-/)).toHaveLength(3);
    expect(screen.getByText(/انفجرت عند أسود الشمال/)).toBeInTheDocument();
    expect(
      within(screen.getByTestId("bomb-time-1")).getByTestId("bomb-result-boom"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("bomb-time-2")).toHaveTextContent(
      "باقي لهم 9 ثواني",
    );
  });
});

describe("the questions ran out", () => {
  it("shows both teams' time, and why the winner won", () => {
    ranOut("b", 11_400, 23_900);
    expect(screen.getByTestId("bomb-time-1")).toHaveTextContent(/^12 ثانية$/);
    expect(screen.getByTestId("bomb-time-2")).toHaveTextContent(
      /^وقتهم أعلى 24 ثانية$/,
    );
    expect(screen.queryByText(/انفجرت/)).toBeNull();
  });

  it("goes under the second when the second is the same", () => {
    ranOut("a", 12_640, 12_180);
    expect(screen.getByTestId("bomb-time-1")).toHaveTextContent("12.7 ثانية");
    expect(screen.getByTestId("bomb-time-2")).toHaveTextContent("12.2 ثانية");
  });

  it("is a draw on equal clocks, with nobody higher", () => {
    ranOut(null, 14_000, 14_000);
    expect(screen.getByTestId("challenge-result-winner")).toHaveTextContent("تعادل!");
    expect(screen.getByTestId("bomb-time-1")).toHaveTextContent(/^14 ثانية$/);
    expect(screen.getByTestId("bomb-time-2")).toHaveTextContent(/^14 ثانية$/);
  });
});

describe("a result saved before the time was kept", () => {
  it("still opens, with its winner and no number", () => {
    show("b", { endedBy: "items-completed", items: items("correct") });
    expect(screen.getByTestId("challenge-result-winner")).toHaveTextContent(
      "كفو يا صقور الرياض!",
    );
    expect(screen.queryByTestId("bomb-time-1")).toBeNull();
    expect(screen.queryByTestId("bomb-time-2")).toBeNull();
    expect(screen.getAllByTestId(/^bomb-result-item-/)).toHaveLength(3);
  });

  it("still draws where the bomb went off", () => {
    show("b", { items: items("timeout") });
    expect(
      within(screen.getByTestId("bomb-time-1")).getByTestId("bomb-result-boom"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("bomb-time-2")).toBeNull();
  });
});
