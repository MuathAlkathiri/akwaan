import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TrialChallengeOf } from "../pack";
import { football1 } from "../packs/football-1";
import { ClosestChallenge } from "./closest-challenge";

const challenge = football1.challenges[0] as TrialChallengeOf<"closest">;
const [hilal, messi, dortmund, madrid] = challenge.rounds.map(
  (round) => round.item,
);
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const choose = (value: number) =>
  fireEvent.change(screen.getByRole("slider"), {
    target: { value: String(value) },
  });
const asked = () => screen.getByRole("heading").textContent;
const press = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function start(from = 0) {
  const onFinish = vi.fn();
  render(
    <ClosestChallenge
      challenge={{ ...challenge, rounds: challenge.rounds.slice(from) }}
      opponentName="مقمق"
      onFinish={onFinish}
    />,
  );
  return onFinish;
}
/** The logo loads and its three seconds go by. */
const look = (alt: string) => {
  fireEvent.load(screen.getByAltText(alt));
  pass(3_100);
};

describe("مين أقرب, colours and numbers", () => {
  it("plays all four rounds and finishes once", () => {
    const onFinish = start();
    expect(screen.getByTestId("trial-tag")).toHaveTextContent("السؤال 1 من 4");
    look("شعار الهلال");
    expect(screen.getByTestId("trial-picture")).toHaveClass("grayscale");
    choose(230);
    press("ثبّتها");
    press("التالي");

    expect(asked()).toBe(messi!.prompt);
    choose(91);
    press("ثبّت الرقم");
    press("التالي");

    look("شعار بوروسيا دورتموند");
    expect(asked()).toBe(dortmund!.prompt);
    choose(51);
    press("ثبّتها");
    press("التالي");

    expect(asked()).toBe(madrid!.prompt);
    choose(121);
    press("ثبّت الرقم");
    expect(screen.getByTestId("trial-score")).toHaveTextContent("4 : 0");
    const next = screen.getByRole("button", { name: "التالي" });
    fireEvent.click(next);
    fireEvent.click(next);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith({
      winner: "player",
      points: 40,
      max: 40,
    });
  });

  it("plays the drawing when a logo will not load", () => {
    start();
    fireEvent.error(screen.getByAltText("شعار الهلال"));
    press("حاول مرة ثانية");
    fireEvent.error(screen.getByAltText("شعار الهلال"));
    expect(screen.getByTestId("trial-drawing")).toBeVisible();
    pass(3_100);
    expect(screen.queryByText(hilal!.prompt)).toBeNull();
    expect(screen.getByText("وش كان لون الفانيلة؟")).toBeVisible();
  });
});

describe("the opponent's lines", () => {
  const said = () => screen.queryByTestId("trial-taunt")?.textContent;

  it("come after the first and the last round", () => {
    start();
    look("شعار الهلال");
    expect(said()).toBeUndefined();
    choose(230);
    press("ثبّتها");
    expect(said()).toBe("مقمق: «خليتها لك.»");
    press("التالي");
    expect(said()).toBeUndefined();
    choose(91);
    press("ثبّت الرقم");
    expect(said()).toBeUndefined();
  });

  it("know a player who let the time run out", () => {
    start();
    look("شعار الهلال");
    pass(15_500);
    expect(said()).toBe("مقمق: «نمت؟»");
  });
});

describe("a number round", () => {
  it("keeps the answer and the opponent's number off the screen until locked", () => {
    start(1);
    expect(screen.getByRole("button", { name: "ثبّت الرقم" })).toBeDisabled();
    expect(screen.getByTestId("closest-value")).toHaveTextContent("؟");
    choose(101);
    expect(document.body.textContent).not.toMatch(/91|84/);
    press("ثبّت الرقم");
    const shown = (id: string) => screen.getByTestId(`trial-number-${id}`);
    expect(shown("player")).toHaveTextContent("101");
    expect(shown("answer")).toHaveTextContent("91");
    expect(shown("opponent")).toHaveTextContent("84");
    expect(screen.getByRole("heading")).toHaveTextContent("مقمق أقرب");
    expect(screen.getByText("جبت 7 من 10")).toBeVisible();
  });

  it("locks the pointer where it stands when time runs out", () => {
    start(1);
    choose(90);
    pass(20_500);
    expect(screen.getByRole("heading")).toHaveTextContent("أنت الأقرب!");
  });

  it("gives the round away when nothing was chosen", () => {
    start(1);
    pass(20_500);
    expect(screen.getByRole("heading")).toHaveTextContent("مقمق أقرب");
    expect(screen.getByText("ما اخترت رقم")).toBeVisible();
    expect(screen.getByTestId("trial-number-player")).toHaveTextContent("؟");
  });
});
