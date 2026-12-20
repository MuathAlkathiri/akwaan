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
  for (let i = 0; i < 200; i += 1) {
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

const held = (side: string) =>
  [...screen.getByTestId(`trial-held-${side}`).querySelectorAll("bdi")]
    .slice(1)
    .map((name) => name.textContent);
const status = () => screen.getByRole("status").textContent;
/** Decides every card that is the player's, until the reveal. */
const playOut = (decide: (name: string) => "keep" | "give") => {
  while (!screen.queryByTestId("trial-top5-reveal")) {
    if (decide(card()!) === "keep") keep();
    else give();
    opponentPlays();
  }
  return screen.getByTestId("trial-top5-reveal");
};
const turnAll = () => {
  for (let i = 0; i < 80; i += 1) pass(100);
};
const right = (name: string) =>
  real.has(cards.find((entry) => entry.name === name)!.id) ? "keep" : "give";

describe("أفضل 5, alone", () => {
  it("shows every name in turn, and no truth before the reveal", () => {
    start();
    const seen = new Set<string>();
    give();
    for (let i = 0; i < 2_000; i += 1) {
      if (screen.queryByTestId("trial-top5-reveal")) break;
      seen.add(card()!);
      expect(leak()).toBeNull();
      expect(screen.queryByTestId("trial-taunt")).toBeNull();
      if (screen.queryByTestId("top5-give")) give();
      else pass(100);
    }
    expect([...seen]).toEqual(cards.map(({ name }) => name));
  });

  it("shows the five places of each side from the first card", () => {
    start();
    const places = (side: string) =>
      screen.getByTestId(`trial-places-${side}`).textContent;
    expect(places("player")).toBe("أماكنك: 0 من 5");
    expect(places("opponent")).toBe("أماكن مقمق: 0 من 5");
    keep();
    expect(held("player")).toEqual([cards[0]!.name]);
    expect(
      screen.getByTestId("trial-held-player").querySelectorAll("li"),
    ).toHaveLength(5);
    opponentPlays();
    // Kept one and was slipped one: both take a place.
    expect(places("player")).toBe("أماكنك: 2 من 5");
    expect(places("opponent")).toBe("أماكن مقمق: 0 من 5");
  });

  it("marks a card that was slipped", () => {
    start();
    keep();
    while (held("player").length < 2) pass(100);
    expect(status()).toBe("دسّها عليك!");
  });

  it("hands the rest to the opponent once the player is full, with no clock to wait for", () => {
    start();
    for (let i = 0; i < 3; i += 1) {
      keep();
      opponentPlays();
    }
    // Three kept and two received: from here nothing is the player's to decide.
    expect(screen.getByTestId("trial-top5-reveal")).toBeVisible();
  });

  it("says why a card moved by itself", () => {
    start();
    for (let i = 0; i < 2; i += 1) {
      keep();
      opponentPlays();
    }
    keep();
    const notes = new Map<string, string>();
    while (!screen.queryByTestId("trial-top5-reveal")) {
      notes.set(card()!, status()!);
      pass(100);
    }
    expect(notes.get("هاري كين")).toBe("امتلأت أماكنك، راحت لمقمق");
    expect(notes.get("كريستيانو رونالدو")).toBe("امتلأت أماكنك، راحت لمقمق");
  });

  it("says when it is the opponent who is full", () => {
    start();
    const notes = new Set<string>();
    while (!screen.queryByTestId("trial-top5-reveal")) {
      if (screen.queryByTestId("top5-give")) give();
      else {
        notes.add(status()!);
        pass(100);
      }
    }
    expect(notes).toContain("امتلأت أماكن مقمق، صارت لك");
  });

  it("keeps the card when fifteen seconds run out", () => {
    start();
    pass(14_500);
    expect(screen.getByTestId("top5-keep")).toBeVisible();
    pass(700);
    expect(status()).toBe("خلص الوقت، بقت عندك");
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
    const reveal = playOut(right);
    expect(reveal).not.toHaveTextContent("23 هدف");
    expect(screen.queryByRole("button", { name: "التالي" })).toBeNull();
    turnAll();
    for (const { name, value } of topFive(cards))
      expect(reveal).toHaveTextContent(`${name}${value} هدف`);
    expect(screen.getByTestId("trial-score")).toHaveTextContent("3 : 2");
    expect(reveal).toHaveTextContent("التحدي لك!");
    expect(reveal).toHaveTextContent("قراراتك الصح 4 من 4، جبت 30 من 30");
    expect(screen.queryByTestId("trial-taunt")).toBeNull();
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

  it("teases a loser who slipped three real names, after the last is turned", () => {
    start();
    playOut((name) => (name === cards[0]!.name ? "keep" : "give"));
    expect(screen.queryByTestId("trial-taunt")).toBeNull();
    pass(4_000);
    expect(screen.queryByTestId("trial-taunt")).toBeNull();
    turnAll();
    expect(screen.getByTestId("trial-taunt")).toHaveTextContent(
      "مقمق: «دسّيت لي 3 صح! أنت معي ولا ضدي؟»",
    );
  });
});
