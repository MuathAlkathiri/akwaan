import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RyoTurn, TrialChallengeOf } from "../pack";
import { games1 } from "../packs/games-1";
import { scoreRyoTurn } from "../rules";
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
    expect(shown()).toContain("مقمق شك فيك");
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

const [asked, read] = challenge.turns;
/** One question alone, with the read or the answer that the case needs. */
const mine = (opponentRead: "trust" | "steal") =>
  ({ ...asked, opponentRead }) as RyoTurn;
const theirs = (right: boolean) => {
  const turn = read as Extract<RyoTurn, { by: "opponent" }>;
  const { options, correctOptionId } = turn.question;
  const wrong = options.find((option) => option.id !== correctOptionId)!.id;
  return { ...turn, opponentOptionId: right ? correctOptionId : wrong };
};
const RIGHT = asked!.question.correctOptionId;
const WRONG = asked!.question.options.find(({ id }) => id !== RIGHT)!.id;

describe("the reveal says why", () => {
  it.each<[string, RyoTurn, string | null, string, number, number]>([
    [
      "right, opponent sure",
      mine("steal"),
      RIGHT,
      "جاوبت صح، بس مقمق كان متأكد منك، فالنقطة له.",
      0,
      1,
    ],
    [
      "right, opponent doubted",
      mine("trust"),
      RIGHT,
      "جاوبت صح ومقمق شك فيك، فالنقطة لك وتنقص منه نقطة.",
      1,
      -1,
    ],
    [
      "wrong, opponent doubted",
      mine("trust"),
      WRONG,
      "غلطت ومقمق شك فيك، فالنقطة له.",
      0,
      1,
    ],
    [
      "wrong, opponent sure",
      mine("steal"),
      WRONG,
      "غلطت، بس مقمق كان متأكد منك، فتنقص منه نقطة.",
      0,
      -1,
    ],
    [
      "out of time, opponent doubted",
      mine("trust"),
      null,
      "خلص وقتك ومقمق شك فيك، فالنقطة له.",
      0,
      1,
    ],
    [
      "out of time, opponent sure",
      mine("steal"),
      null,
      "خلص وقتك، بس مقمق كان متأكد منك، فتنقص منه نقطة.",
      0,
      -1,
    ],
    [
      "he was right, player sure",
      theirs(true),
      "steal",
      "مقمق عرفها وأنت متأكد منه، فالنقطة لك.",
      1,
      0,
    ],
    [
      "he was right, player doubted",
      theirs(true),
      "trust",
      "مقمق عرفها وأنت شكيت فيه، فالنقطة له وتنقص منك نقطة.",
      -1,
      1,
    ],
    [
      "he was wrong, player doubted",
      theirs(false),
      "trust",
      "مقمق غلط وأنت شكيت فيه، فالنقطة لك.",
      1,
      0,
    ],
    [
      "he was wrong, player sure",
      theirs(false),
      "steal",
      "مقمق غلط وأنت متأكد منه، فتنقص منك نقطة.",
      -1,
      0,
    ],
    [
      "he was right, player did not choose",
      theirs(true),
      null,
      "ما اخترت، فتنحسب عليك قراءة غلط.",
      -1,
      1,
    ],
    [
      "he was wrong, player did not choose",
      theirs(false),
      null,
      "ما اخترت، فتنحسب عليك قراءة غلط.",
      -1,
      0,
    ],
  ])("%s", (_name, turn, choice, why, player, opponent) => {
    render(
      <RyoChallenge
        challenge={{ ...challenge, turns: [turn] }}
        opponentName="مقمق"
        onFinish={vi.fn()}
      />,
    );
    if (choice === null) pass(20_100);
    else if (turn.by === "player")
      press(
        new RegExp(
          turn.question.options.find(({ id }) => id === choice)!.label,
        ),
      );
    else press(choice === "steal" ? /متأكد منه/ : /شاك فيه/);

    expect(screen.getByTestId("trial-why").textContent).toBe(why);
    const sign = (value: number) =>
      value > 0 ? `+${value}` : value < 0 ? `−${-value}` : "0";
    expect(screen.getByTestId("trial-points-player").textContent).toBe(
      sign(player),
    );
    expect(screen.getByTestId("trial-points-opponent").textContent).toBe(
      sign(opponent),
    );

    // Each case beside the other, by the same rules that keep the score.
    const happened = turn.by === "player" ? turn.opponentRead : choice;
    for (const as of ["steal", "trust"] as const) {
      const card = screen.getByTestId(`trial-case-${as}`);
      const score =
        turn.by === "player"
          ? scoreRyoTurn({ ...turn, opponentRead: as }, choice)
          : scoreRyoTurn(turn, as);
      const title = (
        turn.by === "player"
          ? { steal: "كان متأكد منك", trust: "كان شاك فيك" }
          : { steal: "كنت متأكد منه", trust: "كنت شاك فيه" }
      )[as];
      expect(card.textContent).toBe(
        `${as === happened ? `اللي صار${title}` : `لو ${title}`}أنت${sign(score.player)}مقمق${sign(score.opponent)}`,
      );
    }
    expect(screen.queryAllByText("اللي صار")).toHaveLength(happened ? 1 : 0);
  });
});
