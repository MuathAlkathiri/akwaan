import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hueColour } from "@/features/live-game-session/closest-colour";
import type { TrialChallengeOf } from "../pack";
import { games1 } from "../packs/games-1";
import { ColourChallenge } from "./colour-challenge";

const challenge = games1.challenges[0] as TrialChallengeOf<"colour">;
const [axe, robot] = challenge.items;
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const picture = () => screen.getByTestId<HTMLImageElement>("trial-picture");
const loaded = () => fireEvent.load(screen.getByAltText(axe!.picture!.alt));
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
/** Past the three seconds, with the pointer in hand. */
const look = () => {
  loaded();
  pass(3_100);
};

describe("تذكّر اللون, alone", () => {
  it("counts the three seconds from the picture, then takes its colour away", () => {
    start();
    pass(8_000);
    expect(screen.queryByRole("slider")).toBeNull();
    loaded();
    pass(2_800);
    expect(screen.queryByRole("slider")).toBeNull();
    pass(300);
    expect(picture()).toHaveAttribute("src", axe!.picture!.url);
    expect(picture()).toHaveClass("grayscale");
    expect(screen.getByText(axe!.prompt)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ثبّتها" })).toBeDisabled();
  });

  it("reveals the picture in colour, both choices and who was nearer", () => {
    start();
    look();
    choose(axe!.hue - 5);
    press("ثبّتها");
    expect(screen.getByRole("heading", { name: "أنت الأقرب!" })).toBeInTheDocument();
    const swatch = (name: string) => screen.getByLabelText(name);
    expect(swatch("لونك")).toHaveStyle({
      background: hueColour(axe!.hue - 5),
    });
    expect(swatch("الصح")).toHaveStyle({ background: hueColour(axe!.hue) });
    expect(swatch("لون مقمق")).toHaveStyle({
      background: hueColour(axe!.opponentHue),
    });
    expect(picture()).not.toHaveClass("grayscale");
    expect(screen.getByTestId("trial-score")).toHaveTextContent("1 : 0");
  });

  it("plays the three pictures and finishes once", () => {
    const onFinish = start();
    for (const item of challenge.items) {
      fireEvent.load(screen.getByAltText(item.picture!.alt));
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

  it("plays and scores the drawing when the picture fails twice", () => {
    start();
    fireEvent.error(screen.getByAltText(axe!.picture!.alt));
    press("حاول مرة ثانية");
    fireEvent.error(screen.getByAltText(axe!.picture!.alt));
    const drawn = axe!.alternate!;
    const paint = () =>
      screen.getByTestId("trial-drawing").getAttribute("data-fill");
    expect(paint()).toBe(hueColour(drawn.hue));
    pass(3_100);
    expect(paint()).toBe("#B9BDC9");
    choose(200);
    expect(paint()).toBe(hueColour(200));
    expect(screen.getByText(drawn.prompt)).toBeInTheDocument();
    choose(drawn.hue);
    press("ثبّتها");
    expect(screen.getByText("جبت 10 من 10")).toBeInTheDocument();
    press("التالي");
    // The next round has its own picture again.
    expect(screen.getByAltText(robot!.picture!.alt)).toBeInTheDocument();
  });

  it("keeps the address that worked when the first try failed", () => {
    start();
    fireEvent.error(screen.getByAltText(axe!.picture!.alt));
    press("حاول مرة ثانية");
    look();
    expect(picture()).toHaveAttribute("src", `${axe!.picture!.url}?retry=1`);
  });

  it("counts a double tap on «ثبّتها» once", () => {
    start();
    look();
    choose(axe!.hue);
    const lock = screen.getByRole("button", { name: "ثبّتها" });
    act(() => {
      lock.click();
      lock.click();
    });
    expect(screen.getByRole("heading", { name: "أنت الأقرب!" })).toBeInTheDocument();
    press("التالي");
    expect(screen.getByAltText(robot!.picture!.alt)).toBeInTheDocument();
  });

  it("takes the pointer where it stands when the time runs out", () => {
    start();
    look();
    choose(axe!.hue);
    pass(15_100);
    expect(screen.getByRole("heading", { name: "أنت الأقرب!" })).toBeInTheDocument();
  });

  it("gives the item away when the pointer never moved", () => {
    start();
    look();
    pass(15_100);
    expect(screen.getByRole("heading", { name: "مقمق أقرب" })).toBeInTheDocument();
    expect(screen.getByText("ما اخترت لون")).toBeInTheDocument();
  });

  it("says so when both are as near", () => {
    start();
    look();
    choose(axe!.hue - 20);
    press("ثبّتها");
    expect(screen.getByRole("heading", { name: "نفس القرب!" })).toBeInTheDocument();
    expect(screen.getByTestId("trial-score")).toHaveTextContent("0 : 0");
  });
});
