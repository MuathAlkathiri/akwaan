import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useTrialClock } from "./use-trial-clock";

const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const hide = (hidden: boolean) =>
  act(() => {
    vi.spyOn(document, "hidden", "get").mockReturnValue(hidden);
    document.dispatchEvent(new Event("visibilitychange"));
  });

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const start = (running = true) => {
  const onExpire = vi.fn();
  const view = renderHook(
    (props: { running: boolean }) =>
      useTrialClock({ durationMs: 15_000, running: props.running, onExpire }),
    { initialProps: { running } },
  );
  return { ...view, onExpire };
};

describe("the trial clock", () => {
  it("counts down and runs out once", () => {
    const { result, onExpire } = start();
    expect(result.current).toEqual({ seconds: 15, fraction: 1 });
    pass(5_000);
    expect(result.current.seconds).toBe(10);
    pass(9_500);
    expect(result.current.seconds).toBe(1);
    expect(onExpire).not.toHaveBeenCalled();
    pass(600);
    expect(result.current).toEqual({ seconds: 0, fraction: 0 });
    pass(20_000);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("holds while the page is hidden", () => {
    const { result, onExpire } = start();
    pass(5_000);
    hide(true);
    pass(60_000);
    hide(false);
    expect(result.current.seconds).toBe(10);
    expect(onExpire).not.toHaveBeenCalled();
    pass(10_100);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("does not charge for a phone that froze without saying so", () => {
    const { result, onExpire } = start();
    pass(5_000);
    vi.setSystemTime(Date.now() + 60_000);
    pass(200);
    expect(result.current.seconds).toBeGreaterThanOrEqual(8);
    expect(onExpire).not.toHaveBeenCalled();
  });

  it("does not start until it is told to, and keeps its time when stopped", () => {
    const { result, rerender, onExpire } = start(false);
    pass(60_000);
    expect(result.current.seconds).toBe(15);
    rerender({ running: true });
    pass(5_000);
    rerender({ running: false });
    pass(60_000);
    expect(result.current.seconds).toBe(10);
    expect(onExpire).not.toHaveBeenCalled();
  });
});
