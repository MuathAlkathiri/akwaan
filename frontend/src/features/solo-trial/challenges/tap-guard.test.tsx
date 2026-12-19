import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { games1 } from "../packs/games-1";
import type { TrialChallengeOf } from "../pack";
import { RaceChallenge } from "./race-challenge";
import { RyoChallenge } from "./ryo-challenge";
import { TapGuard } from "./shared";

// The second of a double tap lands where the next screen's button now is.
let now = 0;
const atOnce = (element: HTMLElement) => fireEvent.click(element);
const tap = (element: HTMLElement) => {
  now += 1_000;
  fireEvent.click(element);
};
const button = (name: string | RegExp) => screen.getByRole("button", { name });

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Date, "now").mockImplementation(() => now);
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("a double tap inside a challenge", () => {
  it("does not choose a level or answer the question behind it", () => {
    render(
      <TapGuard>
        <RaceChallenge
          challenge={games1.challenges[2] as TrialChallengeOf<"race">}
          opponentName="مقمق"
          onFinish={vi.fn()}
        />
      </TapGuard>,
    );
    tap(button("اختر المستوى"));
    atOnce(screen.getByTestId("marhala-difficulty-hard"));
    expect(screen.getByTestId("marhala-difficulty-hard")).toBeVisible();
    tap(screen.getByTestId("marhala-difficulty-easy"));
    atOnce(screen.getByTestId("marhala-option-d"));
    expect(screen.queryByText("غلط!")).toBeNull();
    tap(screen.getByTestId("marhala-option-d"));
    expect(screen.getByText("غلط!")).toBeVisible();
  });

  it("does not skip a reveal or answer the next question", () => {
    render(
      <TapGuard>
        <RyoChallenge
          challenge={games1.challenges[1] as TrialChallengeOf<"ryo">}
          opponentName="مقمق"
          onFinish={vi.fn()}
        />
      </TapGuard>,
    );
    tap(button(/جيسون/));
    atOnce(button("التالي"));
    expect(screen.getByTestId("trial-reveal")).toBeVisible();
    tap(button("التالي"));
    atOnce(button("يلا"));
    expect(button("يلا")).toBeVisible();
    tap(button("يلا"));
    atOnce(button(/شاك فيه/));
    expect(screen.queryByTestId("trial-reveal")).toBeNull();
  });
});
