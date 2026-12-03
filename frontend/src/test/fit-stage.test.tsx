import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FitStage } from "@/features/live-game-session/match/components/fit-stage";

describe("FitStage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders its stage untouched where there is no layout to measure", () => {
    vi.stubGlobal("matchMedia", undefined);
    render(
      <FitStage>
        <p>المرحلة</p>
      </FitStage>,
    );
    const stage = screen.getByTestId("fit-stage");
    expect(stage).toHaveTextContent("المرحلة");
    expect(stage.dataset.fitZoom).toBeUndefined();
  });

  it("leaves a phone-width screen in its natural flow", () => {
    vi.stubGlobal(
      "matchMedia",
      () =>
        ({
          matches: false,
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );
    render(
      <FitStage>
        <p>المرحلة</p>
      </FitStage>,
    );
    expect(screen.getByTestId("fit-stage").dataset.fitZoom).toBeUndefined();
  });

  it("keeps a stage that fits at full size", () => {
    vi.stubGlobal(
      "matchMedia",
      () =>
        ({
          matches: true,
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );
    render(
      <FitStage>
        <p>المرحلة</p>
      </FitStage>,
    );
    // jsdom lays nothing out, so scrollHeight equals clientHeight: it fits.
    expect(screen.getByTestId("fit-stage").dataset.fitZoom).toBe("1.00");
  });
});
