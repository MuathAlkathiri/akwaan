import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TrialChallengeOf } from "../pack";
import { football1 } from "../packs/football-1";
import { topFive } from "../top5-rules";
import { Top5Challenge } from "./top5-challenge";

const challenge = football1.challenges[2] as TrialChallengeOf<"top5">;
const { cards } = challenge;
const real = new Set(topFive(cards).map((card) => card.id));
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const card = () => screen.getByTestId("top5-current-card").textContent;
const keep = () => fireEvent.click(screen.getByTestId("top5-keep"));
const give = () => fireEvent.click(screen.getByTestId("top5-give"));
/** Until the player holds a card again, or the reveal begins. */
const opponentPlays = () => {
  for (let i = 0; i < 100; i += 1) {
    if (screen.queryByTestId("top5-keep")) return;
    if (screen.queryByTestId("trial-top5-reveal")) return;
    pass(100);
  }
  throw new Error("the opponent never finished");
};
/** Nothing that gives an answer away: a figure, or a word about right. */
const leak = () => {
  const text = document.body.textContent!;
  return cards.some(({ value }) => text.includes(`${value} `)) ||
    /هدف|صح|غلط|فخ وطلعت/.test(text)
    ? text
    : null;
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function start() {
  const onFinish = vi.fn();
  render(
    <Top5Challenge
      challenge={challenge}
      opponentName="مقمق"
      onFinish={onFinish}
    />,
  );
  return onFinish;
}

describe("أفضل 5, alone", () => {
  it("deals ten names in turn and shows no truth before the reveal", () => {
    start();
    const seen: string[] = [];
    for (let at = 0; at < 10; at += 2) {
      expect(screen.getByTestId("top5-card-counter")).toHaveTextContent(
        `البطاقة ${at + 1} من 10`,
      );
      seen.push(card()!);
      expect(leak()).toBeNull();
      give();
      expect(leak()).toBeNull();
      for (let i = 0; i < 20 && card() === cards[at]!.name; i += 1) pass(100);
      seen.push(card()!);
      expect(leak()).toBeNull();
      opponentPlays();
    }
    expect(seen).toEqual(cards.map(({ name }) => name));
  });

  it("shows who holds what, and that a card was slipped", () => {
    start();
    give();
    const held = (side: string) =>
      [...screen.getByTestId(`trial-held-${side}`).querySelectorAll("li")].map(
        (item) => item.querySelector("bdi")!.textContent,
      );
    expect(held("opponent")).toEqual(["دي بروين"]);
    while (held("opponent").length < 2) pass(100);
    expect(held("opponent")).toEqual(["دي بروين", "محمد صلاح"]);
    opponentPlays();
    keep();
    while (held("player").length < 2) pass(100);
    expect(held("player")).toEqual(["ماني", "ستيرلينغ"]);
    expect(screen.getByRole("status")).toHaveTextContent("دسّها عليك!");
  });

  it("keeps the card when fifteen seconds run out", () => {
    start();
    pass(14_500);
    expect(screen.getByTestId("top5-keep")).toBeVisible();
    pass(700);
    expect(screen.getByRole("status")).toHaveTextContent(
      "خلص الوقت، بقت عندك",
    );
  });

  it("answers a double tap once", () => {
    start();
    const button = screen.getByTestId("top5-give");
    fireEvent.click(button);
    fireEvent.click(button);
    opponentPlays();
    expect(card()).toBe(cards[2]!.name);
  });

  it("reveals the five with their goals and finishes once", () => {
    const onFinish = start();
    for (let at = 0; at < 10; at += 2) {
      if (real.has(cards[at]!.id)) keep();
      else give();
      opponentPlays();
    }
    const reveal = screen.getByTestId("trial-top5-reveal");
    expect(reveal).not.toHaveTextContent("23 هدف");
    expect(screen.queryByRole("button", { name: "التالي" })).toBeNull();
    for (let i = 0; i < 80; i += 1) pass(100);
    for (const { name, value } of topFive(cards))
      expect(reveal).toHaveTextContent(`${name}${value} هدف`);
    expect(screen.getByTestId("trial-score")).toHaveTextContent("3 : 2");
    expect(reveal).toHaveTextContent("التحدي لك!");
    expect(reveal).toHaveTextContent("قراراتك الصح 5 من 5");
    const next = screen.getByRole("button", { name: "التالي" });
    fireEvent.click(next);
    fireEvent.click(next);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith({
      winner: "player",
      points: 30,
      max: 30,
    });
  });
});
