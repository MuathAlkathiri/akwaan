import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hueColour } from "@/features/live-game-session/closest-colour";
import type { TrialChallengeOf } from "../pack";
import { games1 } from "../packs/games-1";
import { ColourChallenge } from "./colour-challenge";

const challenge = games1.challenges[0] as TrialChallengeOf<"colour">;
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const paint = () =>
  screen.getByTestId("trial-drawing").getAttribute("data-fill");
const choose = (hue: number) =>
  fireEvent.change(screen.getByRole("slider"), {
    target: { value: String(hue) },
  });
const press = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const start = () => {
  const onFinish = vi.fn();
  render(
    <ColourChallenge
      challenge={challenge}
      opponentName="مقمق"
      onFinish={onFinish}
    />,
  );
  return onFinish;
};

describe("تذكّر اللون, alone", () => {
  it("shows the colour for three seconds, then takes it away", () => {
    start();
    expect(paint()).toBe(hueColour(285));
    expect(screen.queryByRole("slider")).toBeNull();
    pass(2_800);
    expect(paint()).toBe(hueColour(285));
    pass(300);
    expect(paint()).toBe("#B9BDC9");
    expect(screen.getByText("وش كان لون السيارة؟")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ثبّتها" })).toBeDisabled();
  });

  it("reveals both colours, the right one and who was nearer", () => {
    start();
    pass(3_100);
    choose(280);
    press("ثبّتها");
    expect(screen.getByText("أنت الأقرب!")).toBeInTheDocument();
    const swatch = (name: string) => screen.getByLabelText(name);
    expect(swatch("لونك")).toHaveStyle({ background: hueColour(280) });
    expect(swatch("لون مقمق")).toHaveStyle({ background: hueColour(265) });
    expect(paint()).toBe(hueColour(285));
    expect(screen.getByTestId("trial-score")).toHaveTextContent("1 : 0");
  });

  it("plays the three drawings and finishes once", () => {
    const onFinish = start();
    for (const item of challenge.items) {
      pass(3_100);
      expect(screen.getByText(item.prompt)).toBeInTheDocument();
      choose(item.hue);
      press("ثبّتها");
      expect(onFinish).not.toHaveBeenCalled();
      const next = screen.getByRole("button", { name: "التالي" });
      fireEvent.click(next);
      fireEvent.click(next);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith({
      winner: "player",
      points: 30,
      max: 30,
    });
  });

  it("counts a double tap on «ثبّتها» once", () => {
    start();
    pass(3_100);
    choose(285);
    const lock = screen.getByRole("button", { name: "ثبّتها" });
    act(() => {
      lock.click();
      lock.click();
    });
    expect(screen.getByText("أنت الأقرب!")).toBeInTheDocument();
    press("التالي");
    expect(paint()).toBe(hueColour(165));
  });

  it("takes the pointer where it stands when the time runs out", () => {
    start();
    pass(3_100);
    choose(285);
    pass(15_100);
    expect(screen.getByText("أنت الأقرب!")).toBeInTheDocument();
  });

  it("gives the item away when the pointer never moved", () => {
    start();
    pass(3_100);
    pass(15_100);
    expect(screen.getByText("مقمق أقرب")).toBeInTheDocument();
    expect(screen.getByText("ما اخترت لون")).toBeInTheDocument();
  });

  it("says so when both are as near", () => {
    start();
    pass(3_100);
    choose(305);
    press("ثبّتها");
    expect(screen.getByText("نفس القرب!")).toBeInTheDocument();
    expect(screen.getByTestId("trial-score")).toHaveTextContent("0 : 0");
  });
});
