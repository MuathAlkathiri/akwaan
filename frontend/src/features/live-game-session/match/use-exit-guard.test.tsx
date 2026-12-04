import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useExitGuard } from "./use-exit-guard";

/** What the browser does when the player presses Back. */
const pressBack = () => {
  act(() => {
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
};

describe("useExitGuard on the shared screen", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("holds a sentinel entry while the Match is on screen", () => {
    const push = vi.spyOn(window.history, "pushState");
    renderHook(() => useExitGuard(true));
    expect(push).toHaveBeenCalledTimes(1);
  });

  it("does not arm itself when the Match is not showing", () => {
    const push = vi.spyOn(window.history, "pushState");
    const { result } = renderHook(() => useExitGuard(false));
    pressBack();
    expect(push).not.toHaveBeenCalled();
    expect(result.current.asking).toBe(false);
  });

  it("asks instead of leaving, and keeps the Match on screen", () => {
    const go = vi
      .spyOn(window.history, "go")
      .mockImplementation(() => undefined);
    const { result } = renderHook(() => useExitGuard(true));

    pressBack();

    expect(result.current.asking).toBe(true);
    // Nothing navigated: the room is still looking at the Match.
    expect(go).not.toHaveBeenCalled();
  });

  it("costs one tap to stay, and Back can be pressed again", () => {
    const go = vi
      .spyOn(window.history, "go")
      .mockImplementation(() => undefined);
    const { result } = renderHook(() => useExitGuard(true));

    pressBack();
    act(() => result.current.stay());
    expect(result.current.asking).toBe(false);

    pressBack();
    expect(result.current.asking).toBe(true);
    expect(go).not.toHaveBeenCalled();
  });

  it("leaves only when the host says so, stepping past its own entry", () => {
    const go = vi
      .spyOn(window.history, "go")
      .mockImplementation(() => undefined);
    const { result } = renderHook(() => useExitGuard(true));

    pressBack();
    act(() => result.current.leave());

    expect(result.current.asking).toBe(false);
    expect(go).toHaveBeenCalledWith(-2);
  });

  it("stops asking once it is leaving", () => {
    vi.spyOn(window.history, "go").mockImplementation(() => undefined);
    const { result } = renderHook(() => useExitGuard(true));

    pressBack();
    act(() => result.current.leave());
    pressBack();

    expect(result.current.asking).toBe(false);
  });

  it("lets go of the browser when the Match screen unmounts", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderHook(() => useExitGuard(true));
    unmount();
    expect(remove).toHaveBeenCalledWith("popstate", expect.any(Function));
  });
});
