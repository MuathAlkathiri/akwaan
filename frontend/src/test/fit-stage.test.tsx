import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FIT_STAGE_MAX_ZOOM,
  FIT_STAGE_MIN_ZOOM,
  FitStage,
} from "@/features/live-game-session/match/components/fit-stage";

const wideScreen = () =>
  vi.stubGlobal(
    "matchMedia",
    () =>
      ({
        matches: true,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );

/**
 * A stage `natural` units tall in a region `region` pixels tall. Zooming the
 * stage by z makes the region z times shorter in the stage's own units, which
 * is all FitStage reads. Returns how often the zoom was written.
 */
function layOut(region: number, natural: number) {
  let writes = 0;
  let height = natural;
  const zoomOf = (element: HTMLElement) => Number(element.style.zoom || 1);
  const restore = [
    ["clientHeight", (el: HTMLElement) => region / zoomOf(el)],
    [
      "scrollHeight",
      (el: HTMLElement) => Math.max(region / zoomOf(el), height),
    ],
    ["clientWidth", () => 1000],
    ["scrollWidth", () => 1000],
  ].map(([name, get]) => {
    const previous = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      name as string,
    );
    Object.defineProperty(HTMLElement.prototype, name as string, {
      configurable: true,
      get(this: HTMLElement) {
        return (get as (el: HTMLElement) => number)(this);
      },
    });
    return () =>
      previous &&
      Object.defineProperty(HTMLElement.prototype, name as string, previous);
  });
  const style = Object.getOwnPropertyDescriptor(
    CSSStyleDeclaration.prototype,
    "zoom",
  );
  let zoom = "";
  Object.defineProperty(CSSStyleDeclaration.prototype, "zoom", {
    configurable: true,
    get: () => zoom,
    set: (value: string) => {
      writes += 1;
      zoom = value;
    },
  });
  return {
    writes: () => writes,
    /** The stage's content grows or shrinks, as an opening panel would. */
    setNatural: (next: number) => {
      height = next;
    },
    restore: () => {
      restore.forEach((undo) => undo());
      if (style)
        Object.defineProperty(CSSStyleDeclaration.prototype, "zoom", style);
      else delete (CSSStyleDeclaration.prototype as { zoom?: string }).zoom;
    },
  };
}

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

  it("grows a stage with room to spare, up to the cap", () => {
    wideScreen();
    render(
      <FitStage>
        <p>المرحلة</p>
      </FitStage>,
    );
    // jsdom lays nothing out, so scrollHeight equals clientHeight: it fits at
    // every size, so it takes the largest.
    expect(screen.getByTestId("fit-stage").dataset.fitZoom).toBe(
      FIT_STAGE_MAX_ZOOM.toFixed(2),
    );
  });

  it("never grows a stage past the cap it declares", () => {
    wideScreen();
    render(
      <FitStage>
        <section data-fit-max-zoom="1">غرفة الانتظار</section>
      </FitStage>,
    );
    // Room to spare, as above — but the waiting room is already laid out
    // against the viewport, and growing it squeezed its panels.
    expect(screen.getByTestId("fit-stage").dataset.fitZoom).toBe("1.00");
  });

  it("zooms a tall stage to the largest size that fits, without scrolling", () => {
    wideScreen();
    const layout = layOut(600, 800);
    try {
      render(
        <FitStage>
          <p>المرحلة</p>
        </FitStage>,
      );
      const stage = screen.getByTestId("fit-stage");
      // 800 units fit 600 pixels at 0.75.
      expect(Number(stage.dataset.fitZoom)).toBeCloseTo(0.75, 1);
      expect(Number(stage.dataset.fitZoom)).toBeLessThanOrEqual(0.75);
      expect(stage.style.overflowY).toBe("hidden");
    } finally {
      layout.restore();
    }
  });

  it("scrolls only once the smallest readable size is not enough", () => {
    wideScreen();
    const layout = layOut(300, 800);
    try {
      render(
        <FitStage>
          <p>المرحلة</p>
        </FitStage>,
      );
      const stage = screen.getByTestId("fit-stage");
      expect(stage.dataset.fitZoom).toBe(FIT_STAGE_MIN_ZOOM.toFixed(2));
      expect(stage.style.overflowY).toBe("auto");
    } finally {
      layout.restore();
    }
  });

  it("leaves the zoom alone while only the countdown's text changes", async () => {
    wideScreen();
    const layout = layOut(600, 800);
    try {
      render(
        <FitStage>
          <p data-testid="clock">30</p>
        </FitStage>,
      );
      const before = layout.writes();
      // A tick: the text node's value changes, nothing else does. Refitting
      // here reset the zoom every second and flashed the macOS scrollbar.
      await act(async () => {
        screen.getByTestId("clock").firstChild!.nodeValue = "29";
        await new Promise((resolve) => requestAnimationFrame(resolve));
        await new Promise((resolve) => requestAnimationFrame(resolve));
      });
      expect(layout.writes()).toBe(before);
    } finally {
      layout.restore();
    }
  });

  it("steps down when the stage settles taller a frame after it was fitted", async () => {
    wideScreen();
    const layout = layOut(600, 500);
    try {
      render(
        <FitStage>
          <p>المرحلة</p>
        </FitStage>,
      );
      const stage = screen.getByTestId("fit-stage");
      const first = Number(stage.dataset.fitZoom);
      // Something inside sizes itself on the next frame (a ring sized by its
      // own ResizeObserver) and the stage comes out taller than measured,
      // without any change FitStage observes.
      layout.setNatural(800);
      await act(async () => {
        for (let i = 0; i < 4; i += 1)
          await new Promise((resolve) => requestAnimationFrame(resolve));
      });
      const settled = Number(stage.dataset.fitZoom);
      expect(settled).toBeLessThan(first);
      // 800 units in 600 pixels fit at three quarters.
      expect(settled).toBeLessThanOrEqual(0.75);
      expect(settled).toBeGreaterThan(0.7);
    } finally {
      layout.restore();
    }
  });

  it("refits when its content grows with no change to the tree", async () => {
    wideScreen();
    const observers: ResizeObserverCallback[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: ResizeObserverCallback) {
          observers.push(callback);
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    const layout = layOut(600, 500);
    try {
      render(
        <FitStage>
          <p>stage</p>
        </FitStage>,
      );
      const stage = screen.getByTestId("fit-stage");
      const before = Number(stage.dataset.fitZoom);
      // A panel finishes opening by transition: taller, same tree.
      layout.setNatural(800);
      // Only the content's observer fires: the region itself did not change.
      const content = observers[1];
      expect(content).toBeDefined();
      await act(async () => {
        content!([], {} as ResizeObserver);
        await new Promise((resolve) => requestAnimationFrame(resolve));
      });
      expect(Number(stage.dataset.fitZoom)).toBeLessThan(before);
      expect(stage.scrollHeight).toBeLessThanOrEqual(stage.clientHeight + 1);
    } finally {
      layout.restore();
    }
  });
});
