import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { QuestionReveal } from "@/features/live-game-session/match/components/question-reveal";
import {
  revealKey,
  type RevealMoment,
} from "@/features/live-game-session/match/reveal/reveal-moment";

const teams = [
  { id: "t1", name: "الصقور" },
  { id: "t2", name: "Red Lions" },
];

function moment(overrides: Partial<RevealMoment> = {}): RevealMoment {
  return {
    key: "k",
    resolvedAt: "2026-12-04T10:00:00.000Z",
    verdict: "correct",
    correctAnswer: "الرياض",
    teamId: "t1",
    points: 3,
    ...overrides,
  };
}

describe("QuestionReveal", () => {
  it("shows the verdict, the correct answer and the team's points", () => {
    render(<QuestionReveal moment={moment()} teams={teams} size="stage" />);
    const root = screen.getByTestId("question-reveal");
    expect(root).toHaveAttribute("data-verdict", "correct");
    expect(root).toHaveAttribute("role", "status");
    expect(root).toHaveTextContent("صح ✓");
    expect(root).toHaveTextContent("الإجابة الصحيحة");
    expect(screen.getByTestId("question-reveal-answer")).toHaveTextContent(
      "الرياض",
    );
    expect(screen.getByTestId("question-reveal-team")).toHaveTextContent(
      "الصقور",
    );
    expect(screen.getByTestId("question-reveal-points")).toHaveTextContent(
      "+3",
    );
  });

  it("serves an image answer from the API, never as a raw upload path", () => {
    const { container } = render(
      <QuestionReveal
        moment={moment({
          correctMedia: { kind: "image", value: "/uploads/piece.png" },
        })}
        teams={teams}
        size="stage"
      />,
    );
    const src = container.querySelector("img")?.getAttribute("src") ?? "";
    expect(src).toMatch(/^https?:\/\/.+\/uploads\/piece\.png$/);
  });

  it("wrong shakes, nobody fades", () => {
    const { rerender } = render(
      <QuestionReveal
        moment={moment({ verdict: "wrong" })}
        teams={teams}
        size="compact"
      />,
    );
    expect(screen.getByTestId("question-reveal")).toHaveClass(
      "animate-reveal-shake",
    );
    expect(screen.getByTestId("question-reveal")).toHaveTextContent("غلط ✗");
    rerender(
      <QuestionReveal
        moment={moment({ verdict: "nobody", teamId: null, points: undefined })}
        teams={teams}
        size="compact"
      />,
    );
    const root = screen.getByTestId("question-reveal");
    expect(root).toHaveClass("animate-reveal-fade");
    expect(root).toHaveTextContent("ما أحد جاوب");
    expect(screen.queryByTestId("question-reveal-points")).toBeNull();
    expect(screen.queryByTestId("question-reveal-team")).toBeNull();
  });

  it("correct pops", () => {
    render(<QuestionReveal moment={moment()} teams={teams} size="stage" />);
    expect(screen.getByTestId("question-reveal")).toHaveClass(
      "animate-reveal-pop",
    );
  });

  it("a colour answer shows a swatch", () => {
    render(
      <QuestionReveal
        moment={moment({ correctMedia: { kind: "colour", value: "#ff0000" } })}
        teams={teams}
        size="stage"
      />,
    );
    expect(screen.getByTestId("question-reveal-swatch")).toHaveStyle({
      backgroundColor: "#ff0000",
    });
  });

  it("long answers and Latin team names wrap", () => {
    render(
      <QuestionReveal
        moment={moment({ correctAnswer: "ا".repeat(60), teamId: "t2" })}
        teams={teams}
        size="compact"
      />,
    );
    expect(screen.getByTestId("question-reveal-answer")).toHaveClass(
      "[overflow-wrap:anywhere]",
    );
    expect(
      screen.getByTestId("question-reveal-team").querySelector("bdi"),
    ).toHaveTextContent("Red Lions");
  });

  it("keeps a Latin or numeric run in the correct answer in its own order", () => {
    render(
      <QuestionReveal
        moment={moment({ correctAnswer: "موسم 2003-04" })}
        teams={teams}
        size="stage"
      />,
    );
    const answer = screen.getByTestId("question-reveal-answer");
    expect(answer.querySelector('[dir="ltr"]')).toHaveTextContent("2003-04");
    expect(answer).toHaveClass("[overflow-wrap:anywhere]");
  });

  it("hides the answer row when there is no answer, and points when 0", () => {
    render(
      <QuestionReveal
        moment={moment({ correctAnswer: "", points: 0 })}
        teams={teams}
        size="stage"
      />,
    );
    expect(screen.queryByTestId("question-reveal-answer")).toBeNull();
    expect(screen.queryByText("الإجابة الصحيحة")).toBeNull();
    expect(screen.queryByTestId("question-reveal-points")).toBeNull();
  });
});

describe("revealKey", () => {
  it("joins mode, item and instant", () => {
    expect(revealKey("bomb", 2, "t")).toBe("bomb:2:t");
  });
});
