import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TrialChallengeOf, TrialLevel } from "../pack";
import { GAMES_1_FILES, games1With } from "../packs/games-1";
import { RaceChallenge } from "./race-challenge";

const challenge = games1With(GAMES_1_FILES)
  .challenges[2] as TrialChallengeOf<"race">;
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
/** Let every beat of a narrated move run out. */
const settle = () => {
  for (let beat = 0; beat < 130; beat += 1) pass(100);
};
const shown = () => document.body.textContent ?? "";
const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const level = (value: TrialLevel) =>
  fireEvent.click(screen.getByTestId(`marhala-difficulty-${value}`));
const stationsOf = (value: TrialLevel) =>
  [
    ...screen
      .getByTestId(`marhala-difficulty-${value}`)
      .querySelectorAll("[data-kind]"),
  ].map((node) => `${node.textContent}:${node.getAttribute("data-kind")}`);
const token = (id: "player" | "opponent") =>
  Number(screen.getByTestId(`marhala-token-${id}`).dataset.position);
const clock = () => screen.getByRole("timer").textContent;

const questionAt = (turn: number, value: TrialLevel) =>
  challenge.turns[turn]!.questions[value];
/** Answer the question on screen, or its alternate, right or wrong. */
const answer = (turn: number, value: TrialLevel, right: boolean) => {
  const question = questionAt(turn, value);
  const option = question.options.find(
    (entry) => (entry.id === question.correctOptionId) === right,
  )!;
  if (question.media?.type === "image")
    fireEvent.load(document.querySelector("main img")!);
  if (question.media?.type === "audio")
    fireEvent.playing(document.querySelector("audio")!);
  fireEvent.click(screen.getByTestId(`marhala-option-${option.id}`));
};
const playTurn = (turn: number, value: TrialLevel, right: boolean) => {
  press(turn === 0 ? "اختر المستوى" : "دورك");
  level(value);
  answer(turn, value, right);
  if (right) press("ارم النرد");
  else press("التالي");
  settle();
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const start = () => {
  const onFinish = vi.fn();
  render(
    <RaceChallenge
      challenge={challenge}
      opponentName="معذه"
      onFinish={onFinish}
    />,
  );
  return onFinish;
};

describe("المرحلة, alone", () => {
  it("offers three levels with their stations and never names a game", () => {
    start();
    expect(document.querySelectorAll("[data-station]")).toHaveLength(10);
    press("اختر المستوى");
    expect(shown()).toContain("وش تختار؟");
    expect(stationsOf("easy")).toEqual(["2:plain", "3:up"]);
    expect(stationsOf("medium")).toEqual(["3:up", "4:plain"]);
    expect(stationsOf("hard")).toEqual(["4:plain", "5:plain"]);
    for (const turn of challenge.turns)
      for (const question of Object.values(turn.questions))
        expect(shown()).not.toContain(question.game);
  });

  it("chooses متوسط for a player who does not", () => {
    start();
    press("اختر المستوى");
    pass(10_100);
    expect(screen.getByTestId("marhala-phone-prompt")).toHaveTextContent(
      questionAt(0, "medium").prompt,
    );
    expect(shown()).toContain("متوسط");
    expect(shown()).toContain("فيفا");
  });

  it("holds the clock until the picture is there", () => {
    start();
    press("اختر المستوى");
    level("medium");
    pass(9_000);
    expect(clock()).toBe("15");
    expect(screen.getByTestId("marhala-option-a")).toBeDisabled();
    fireEvent.load(document.querySelector("main img")!);
    pass(5_000);
    expect(clock()).toBe("10");
  });

  it("asks the text alternate when the picture will not come", () => {
    start();
    press("اختر المستوى");
    level("medium");
    fireEvent.error(document.querySelector("main img")!);
    press("حاول مرة ثانية");
    fireEvent.error(document.querySelector("main img")!);
    const alternate = questionAt(0, "medium").alternate!;
    expect(screen.getByTestId("marhala-phone-prompt")).toHaveTextContent(
      alternate.prompt,
    );
    expect(clock()).toBe("15");
    pass(5_000);
    expect(clock()).toBe("10");
    fireEvent.click(
      screen.getByTestId(`marhala-option-${alternate.correctOptionId}`),
    );
    expect(shown()).toContain("صح عليك!");
  });

  it("moves by the pack's die on a right answer, ladder and all", () => {
    start();
    press("اختر المستوى");
    level("hard");
    answer(0, "hard", true);
    expect(shown()).toContain("يطلع لك من 3 إلى 4");
    const die = screen.getByRole("button", { name: "ارم النرد" });
    act(() => {
      die.click();
      die.click();
    });
    expect(shown()).toContain("طلع لك 3");
    settle();
    expect(token("player")).toBe(4);
    expect(token("opponent")).toBe(1);
  });

  it("stays put on a wrong answer, and shows the right one", () => {
    start();
    press("اختر المستوى");
    level("easy");
    answer(0, "easy", false);
    expect(shown()).toContain("غلط!");
    expect(screen.getByTestId("trial-right-answer")).toHaveTextContent(
      "فلوريدا",
    );
    press("التالي");
    settle();
    expect(token("player")).toBe(1);
  });

  it("counts a question that ran out as wrong", () => {
    start();
    press("اختر المستوى");
    level("easy");
    pass(15_100);
    expect(shown()).toContain("خلص الوقت!");
  });

  it("walks the opponent to 1, 5 and 7, and finishes once", () => {
    const onFinish = start();
    const stands = [1, 5, 7];
    stands.forEach((station, turn) => {
      playTurn(turn, "easy", false);
      expect(token("opponent")).toBe(station);
    });
    expect(shown()).toContain("معذه وصل أبعد");
    const next = screen.getByRole("button", { name: "التالي" });
    expect(onFinish).not.toHaveBeenCalled();
    fireEvent.click(next);
    fireEvent.click(next);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith({
      winner: "opponent",
      points: 0,
      max: 30,
    });
  });

  it("ends the moment the player reaches the finish", () => {
    const onFinish = start();
    playTurn(0, "medium", true); // 1 + 3 = 4
    expect(token("player")).toBe(4);
    playTurn(1, "easy", true); // 4 + 2 = 6
    playTurn(2, "hard", true); // 6 + 4 = 10
    expect(token("player")).toBe(10);
    expect(token("opponent")).toBe(5);
    expect(shown()).toContain("وصلت!");
    press("التالي");
    expect(onFinish).toHaveBeenCalledWith({
      winner: "player",
      points: 30,
      max: 30,
    });
  });

  it("speaks to one person", () => {
    start();
    press("اختر المستوى");
    expect(shown()).not.toMatch(/أنتم|تختارون|فريق|عيونكم/);
  });
});
