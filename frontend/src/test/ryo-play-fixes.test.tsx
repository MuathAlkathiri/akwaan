import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChallengeCount } from "@/features/live-game-session/match/components/stage/challenge-count";
import { mobilePhaseOf } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";

/**
 * Fixes from a real local play-through of «اقرأ خصمك» (TV, laptop, three
 * phones): the count stepped backwards, the phone's turn flash covered the
 * «3», and the count's start drifted between session ticks.
 */

describe("the count never steps back", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("holds «2» when a later snapshot moves the start a little later", () => {
    const t0 = Date.now();
    const view = render(<ChallengeCount startAt={t0} size="tv" />);
    act(() => {
      vi.advanceTimersByTime(700);
    });
    expect(screen.getByTestId("challenge-count")).toHaveAttribute("data-step", "1");
    // A new clock offset puts the start 80 ms later: derived time is back in «3».
    view.rerender(<ChallengeCount startAt={t0 + 80} size="tv" />);
    act(() => {
      vi.advanceTimersByTime(40);
    });
    expect(screen.getByTestId("challenge-count")).toHaveAttribute("data-step", "1");
  });

  it("a fresh mount (a refresh) still joins from the server's time", () => {
    const t0 = Date.now() - 1_400;
    render(<ChallengeCount startAt={t0} size="phone" />);
    expect(screen.getByTestId("challenge-count")).toHaveAttribute("data-step", "2");
  });
});

describe("the phone's turn starts with the question, not over the count", () => {
  const ryo = (visibleFrom: string) =>
    ({
      sessionId: "s",
      revision: 3,
      serverTimestamp: "2026-01-01T00:00:00.000Z",
      status: "active",
      teams: [],
      participants: [],
      availableActions: [],
      match: { stage: { key: "challenge" } },
      gameplay: {
        runtimeId: "r",
        mode: { key: "read-your-opponent", version: 1 },
        availableActions: ["submission:create"],
        modeState: {},
        activeRound: {
          interaction: {
            status: "open",
            prompt: {
              visibleFrom,
              payload: { actorRole: "answering", isAssignedActor: true },
            },
          },
        },
      },
    }) as unknown as LiveSessionSnapshot;

  it("waits while the question is still behind its count", () => {
    const visible = Date.parse("2026-01-01T00:00:02.000Z");
    expect(mobilePhaseOf(ryo("2026-01-01T00:00:02.000Z"), visible - 1_000)).toBe(
      "waiting",
    );
    expect(mobilePhaseOf(ryo("2026-01-01T00:00:02.000Z"), visible + 10)).toBe(
      "action",
    );
  });
});
