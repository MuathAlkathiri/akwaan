import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TrialChallengeOf } from "../pack";
import { games1 } from "../packs/games-1";
import { RyoChallenge } from "./ryo-challenge";

const challenge = games1.challenges[1] as TrialChallengeOf<"ryo">;
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const next = () => press("التالي");
const shown = () => document.body.textContent ?? "";
const score = () => screen.getByTestId("trial-score").textContent;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const start = () => {
  const onFinish = vi.fn();
  render(
    <RyoChallenge
      challenge={challenge}
      opponentName="مقمق"
      onFinish={onFinish}
    />,
  );
  return onFinish;
};

describe("اقرأ خصمك, alone", () => {
  it("alternates, reveals each question and finishes once with 40", () => {
    const onFinish = start();

    expect(shown()).toContain("مين كان في الجيش قبل؟");
    expect(shown()).toContain("GTA 6");
    expect(shown()).not.toContain("شاك فيك");
    press(/جيسون/);
    expect(shown()).toContain("صح عليك!");
    expect(shown()).toContain("مقمق كان شاك فيك");
    expect(screen.getByTestId("trial-points-player")).toHaveTextContent("+1");
    expect(screen.getByTestId("trial-points-opponent")).toHaveTextContent("−1");
    expect(score()).toBe("1 : -1");
    next();

    // The other half is explained when it comes, once, with no clock running.
    expect(shown()).toContain("مقمق يجاوب، وجوابه مخفي عنك.");
    expect(shown()).toContain("توقعك صح: +1. توقعك غلط: −1.");
    expect(shown()).not.toContain("هالاند");
    pass(60_000);
    expect(shown()).not.toContain("خلص الوقت!");
    press("يلا");

    expect(shown()).toContain("هالاند؟ من يومه وحش!");
    for (const option of ["58", "64", "70", "75"])
      expect(screen.getByText(option)).toBeInTheDocument();
    press(/شاك فيه/);
    expect(shown()).toContain("قراءتك صح!");
    expect(screen.getByTestId("trial-opponent-answer")).toHaveTextContent("75");
    expect(screen.getByTestId("trial-right-answer")).toHaveTextContent("58");
    next();

    press(/Nomad/);
    expect(shown()).toContain("مقمق كان متأكد منك");
    expect(screen.getByTestId("trial-points-player")).toHaveTextContent("0");
    next();

    expect(shown()).toContain("مختمها مرتين، لا تشك فيني.");
    press(/متأكد منه/);
    const button = screen.getByRole("button", { name: "التالي" });
    expect(onFinish).not.toHaveBeenCalled();
    fireEvent.click(button);
    fireEvent.click(button);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith({
      winner: "player",
      points: 40,
      max: 40,
    });
  });

  it("keeps the opponent's answer out of the page until the player decides", () => {
    start();
    press(/جيسون/);
    next();
    press("يلا");
    expect(screen.queryByTestId("trial-opponent-answer")).toBeNull();
    expect(document.body.innerHTML).not.toMatch(/مقمق جاوب/);
    expect(screen.getByRole("button", { name: /متأكد منه/ })).toBeEnabled();
    expect(shown()).not.toMatch(/منهم|فيهم|لكم/);
  });

  it("shows the right answer after a wrong one", () => {
    start();
    press(/كال/);
    expect(shown()).toContain("غلط!");
    expect(screen.getByTestId("trial-right-answer")).toHaveTextContent("جيسون");
    expect(screen.getByTestId("trial-points-opponent")).toHaveTextContent("+1");
  });

  it("counts a timeout as wrong, on both kinds of turn", () => {
    start();
    pass(20_100);
    expect(shown()).toContain("خلص الوقت!");
    expect(score()).toBe("0 : 1");
    next();
    press("يلا");
    pass(20_100);
    expect(shown()).toContain("خلص الوقت!");
    expect(screen.getByTestId("trial-points-player")).toHaveTextContent("−1");
  });

  it("takes the first of two taps", () => {
    start();
    const right = screen.getByRole("button", { name: /جيسون/ });
    const wrong = screen.getByRole("button", { name: /كال/ });
    act(() => {
      right.click();
      wrong.click();
    });
    expect(shown()).toContain("صح عليك!");
    next();
    press("يلا");
    expect(shown()).toContain("هالاند");
  });
});
