import { afterEach, describe, expect, it } from "vitest";
import {
  HOST_SCALE_MAX,
  HOST_SCALE_MIN,
  applyHostScale,
  cssZoomOf,
  hostScaleBootScript,
  hostScaleFor,
  hostScaleForPath,
  hostScaleModeFor,
  isHostScalePath,
} from "@/components/layout/host-scale";

/**
 * Host screens are drawn to the size of the room's screen: the laptop they
 * were designed on (1440 wide) stays as it is, a television grows, a Match
 * screen on a small laptop shrinks a little while a page of the website never
 * does, and phones and admin are never touched.
 */
describe("hostScaleFor", () => {
  it("keeps the design laptop at about its own size", () => {
    // A 1440×900 laptop shows about 1440×800 under the browser's bars.
    expect(hostScaleFor(1440, 800)).toBeCloseTo(0.99, 2);
    expect(hostScaleFor(1440, 810)).toBe(1);
  });

  it("grows the screen on a television", () => {
    expect(hostScaleFor(1920, 1080)).toBe(1.33);
    expect(hostScaleFor(2560, 1440)).toBe(1.78);
  });

  it("is led by the tighter of width and height", () => {
    // A television in a window: the height decides.
    expect(hostScaleFor(1920, 970)).toBeCloseTo(970 / 810, 2);
    // A narrow, tall window: the width decides.
    expect(hostScaleFor(1100, 1200)).toBeCloseTo(1100 / 1440, 1);
  });

  it("stays between the readable minimum and the poster maximum", () => {
    expect(hostScaleFor(3840, 2160)).toBe(HOST_SCALE_MAX);
    expect(hostScaleFor(7680, 4320)).toBe(HOST_SCALE_MAX);
    expect(hostScaleFor(1024, 600)).toBe(HOST_SCALE_MIN);
  });

  it("never touches a phone", () => {
    expect(hostScaleFor(390, 844)).toBe(1);
    expect(hostScaleFor(767, 1024)).toBe(1);
  });

  it("does nothing with a viewport it cannot measure", () => {
    expect(hostScaleFor(0, 0)).toBe(1);
    expect(hostScaleFor(Number.NaN, 900)).toBe(1);
  });
});

describe("hostScaleModeFor", () => {
  it.each([
    "/matches/session-1",
    "/matches/session-1/results",
    "/live-sessions/s-1/screen",
    "/far/view_x/screen",
    "/dev/host-screens",
  ])("fits the Match screen %s both ways", (path) => {
    expect(hostScaleModeFor(path)).toBe("match");
  });

  it.each([
    "/",
    "/worlds",
    "/worlds/w-1",
    "/matches",
    "/matches/new",
    "/shop",
    "/faq",
    "/terms",
    "/login",
    "/how-to-play",
  ])("only grows the site page %s", (path) => {
    expect(hostScaleModeFor(path)).toBe("site");
  });

  it.each([
    "/admin",
    "/admin/worlds",
    "/join/live-session/ABC123",
    "/try",
    "/try/football-1",
    "/dev/explainer/bomb",
    "/live-sessions/s-1",
  ])("leaves %s alone", (path) => {
    expect(hostScaleModeFor(path)).toBe("none");
    expect(isHostScalePath(path)).toBe(false);
  });
});

describe("hostScaleForPath", () => {
  // Owner report 2026-12-21: on a laptop home was drawn at 0.80–0.94 while the
  // prices page stayed at 1, so the header looked squeezed and going from
  // prices to home shrank the whole screen.
  it.each([
    [1280, 720],
    [1366, 650],
    [1440, 800],
    [1536, 760],
    [1024, 600],
  ])("draws home as designed on a %ix%i laptop", (w, h) => {
    expect(hostScaleForPath("/", w, h)).toBe(1);
    expect(hostScaleForPath("/worlds/w-1", w, h)).toBe(1);
  });

  it.each([
    [1280, 720],
    [1366, 650],
    [1920, 970],
    [1920, 1080],
    [2560, 1440],
  ])("gives prices and home the same zoom at %ix%i", (w, h) => {
    expect(hostScaleForPath("/shop", w, h)).toBe(hostScaleForPath("/", w, h));
    expect(hostScaleForPath("/faq", w, h)).toBe(hostScaleForPath("/", w, h));
    expect(hostScaleForPath("/matches/new", w, h)).toBe(
      hostScaleForPath("/", w, h),
    );
  });

  it("still grows home on a television", () => {
    expect(hostScaleForPath("/", 1920, 1080)).toBe(1.33);
    expect(hostScaleForPath("/", 1920, 970)).toBeCloseTo(970 / 810, 2);
  });

  it("still fits a Match screen both ways", () => {
    expect(hostScaleForPath("/matches/s-1", 1280, 720)).toBe(0.89);
    expect(hostScaleForPath("/matches/s-1", 1024, 600)).toBe(HOST_SCALE_MIN);
    expect(hostScaleForPath("/matches/s-1", 1920, 1080)).toBe(1.33);
  });

  it("never touches a phone", () => {
    expect(hostScaleForPath("/", 375, 812)).toBe(1);
    expect(hostScaleForPath("/shop", 375, 812)).toBe(1);
  });

  it("gives admin no zoom even on a television", () => {
    expect(hostScaleForPath("/admin", 1920, 1080)).toBe(1);
    expect(hostScaleForPath("/matches/s-1", 1920, 1080)).toBe(1.33);
  });
});

describe("applyHostScale", () => {
  afterEach(() => applyHostScale(document.body, 1));

  it("writes the zoom and the variable viewport units are divided by", () => {
    applyHostScale(document.body, 1.33);
    expect(document.body.style.getPropertyValue("--host-zoom")).toBe("1.33");
    expect(document.body.dataset.hostScale).toBe("1.33");
  });

  it("clears everything at 1, so nothing is left behind on other pages", () => {
    applyHostScale(document.body, 2);
    applyHostScale(document.body, 1);
    expect(document.body.style.getPropertyValue("--host-zoom")).toBe("");
    expect(document.body.dataset.hostScale).toBeUndefined();
  });
});

describe("hostScaleBootScript", () => {
  afterEach(() => applyHostScale(document.body, 1));

  /** Runs the script against a pretend location and viewport. */
  function boot(pathname: string, width: number, height: number) {
    applyHostScale(document.body, 1);
    const run = new Function(
      "location",
      "innerWidth",
      "innerHeight",
      "document",
      hostScaleBootScript(),
    );
    run({ pathname }, width, height, document);
    return Number(document.body.dataset.hostScale ?? 1);
  }

  it.each([
    ["/", 1920, 1080],
    ["/matches/s-1", 3840, 2160],
    ["/matches/s-1", 1280, 720],
    ["/worlds/w-1", 1366, 768],
    ["/live-sessions/s-1/screen", 2560, 1440],
    ["/admin", 1920, 1080],
    ["/join/live-session/X", 1920, 1080],
    ["/faq", 1920, 1080],
    ["/shop", 1366, 650],
    ["/", 1280, 720],
    ["/", 1366, 650],
    ["/matches/new", 1280, 720],
    ["/matches/s-1", 1366, 650],
    ["/try/football-1", 1920, 1080],
    ["/live-sessions/s-1", 1920, 1080],
    ["/", 390, 844],
    ["/", 1440, 810],
  ])("agrees with hostScaleForPath on %s at %ix%i", (path, w, h) => {
    expect(boot(path, w, h)).toBe(hostScaleForPath(path, w, h));
  });
});

describe("cssZoomOf", () => {
  it("reads the browser's effective zoom, and 1 where it has none", () => {
    expect(cssZoomOf(null)).toBe(1);
    expect(cssZoomOf(document.body)).toBe(1);
    expect(cssZoomOf({ currentCSSZoom: 1.5 } as unknown as Element)).toBe(1.5);
  });
});
