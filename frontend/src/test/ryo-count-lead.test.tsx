import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CHALLENGE_COUNT_LEAD_MS,
  CHALLENGE_COUNT_MS,
  CHALLENGE_COUNT_STEP_MS,
  ChallengeCount,
} from "@/features/live-game-session/match/components/stage/challenge-count";
import {
  RYO_COUNT_LEAD_MS,
  RYO_COUNTDOWN_MS,
  ryoCountWindow,
} from "@/features/live-game-session/components/ryo-view-model";

/**
 * The count before the first question started at activation, so a screen that
 * got the state a few hundred milliseconds late lost its «3» (650 ms). The
 * server now opens the question `lead + count` after activation; the lead shows
 * the count's screen with an empty disc, and «3» lands on its own beat.
 */

const ACTIVATED = Date.parse("2026-01-01T00:00:00.000Z");
const VISIBLE_MS = ACTIVATED + RYO_COUNT_LEAD_MS + RYO_COUNTDOWN_MS;
const VISIBLE = new Date(VISIBLE_MS).toISOString();

describe("the lead before the count", () => {
  it("is 1200 ms, shared by every challenge that counts", () => {
    expect(RYO_COUNT_LEAD_MS).toBe(1200);
    expect(CHALLENGE_COUNT_LEAD_MS).toBe(1200);
    expect(RYO_COUNTDOWN_MS).toBe(CHALLENGE_COUNT_MS);
  });

  it("reads as «before the count» while more than the count is left", () => {
    const lead = ryoCountWindow({
      itemIndex: 0,
      visibleFrom: VISIBLE,
      serverNowMs: ACTIVATED + 800,
    });
    expect(lead).toMatchObject({ before: true, step: undefined });
    expect(lead?.startServerMs).toBe(VISIBLE_MS - RYO_COUNTDOWN_MS);
    const three = ryoCountWindow({
      itemIndex: 0,
      visibleFrom: VISIBLE,
      serverNowMs: ACTIVATED + RYO_COUNT_LEAD_MS,
    });
    expect(three).toMatchObject({ before: false, step: 0 });
  });

  it("covers the whole lead, with no fixed margin", () => {
    expect(
      ryoCountWindow({
        itemIndex: 0,
        visibleFrom: VISIBLE,
        serverNowMs: ACTIVATED,
      }),
    ).toMatchObject({ before: true });
  });
});

describe("a screen that receives the state 800 ms late", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the empty disc, then starts from «3», each face sounding once", () => {
    // 800 ms into the 1200 ms lead: the count starts 400 ms from now.
    const startAt = Date.now() + (RYO_COUNT_LEAD_MS - 800);
    const steps: number[] = [];
    const onStep = (step: number) => steps.push(step);
    const view = render(
      <ChallengeCount startAt={startAt} size="tv" onStep={onStep} />,
    );
    const disc = () => screen.getByTestId("challenge-count");
    expect(disc()).toHaveAttribute("data-step", "before");
    expect(disc()).toHaveTextContent("");
    expect(steps).toEqual([]);

    act(() => {
      vi.advanceTimersByTime(420);
    });
    expect(disc()).toHaveAttribute("data-step", "0");
    expect(disc()).toHaveTextContent("3");

    // Re-renders and small start shifts from later snapshots repeat nothing.
    for (let i = 0; i < 10; i += 1) {
      view.rerender(
        <ChallengeCount
          startAt={startAt + (i % 2 ? 30 : -30)}
          size="tv"
          onStep={onStep}
        />,
      );
      act(() => {
        vi.advanceTimersByTime(CHALLENGE_COUNT_STEP_MS / 2);
      });
    }
    act(() => {
      vi.advanceTimersByTime(CHALLENGE_COUNT_MS);
    });
    expect(disc()).toHaveAttribute("data-step", "3");
    expect(steps).toEqual([0, 1, 2, 3]);
  });

  it("a refresh mid-count still joins where the room is", () => {
    render(<ChallengeCount startAt={Date.now() - 1_400} size="phone" />);
    expect(screen.getByTestId("challenge-count")).toHaveAttribute(
      "data-step",
      "2",
    );
  });
});
