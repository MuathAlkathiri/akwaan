import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Analytics = typeof import("./analytics");
let analytics: Analytics;

const sent = () =>
  (window.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>));
const scripts = () =>
  document.head.querySelectorAll('script[src*="googletagmanager"]');

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_GA_ID", "G-TEST123");
  delete window.dataLayer;
  Reflect.deleteProperty(window, "ga-disable-G-TEST123");
  scripts().forEach((script) => script.remove());
  analytics = await import("./analytics");
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("what is reported", () => {
  it("never names a room, and leaves out admin and players' phones", () => {
    const { reportedPath } = analytics;
    expect(reportedPath("/matches/abc123")).toBe("/matches/room");
    expect(reportedPath("/matches/new")).toBe("/matches/new");
    expect(reportedPath("/matches")).toBe("/matches");
    expect(reportedPath("/join/live-session/YQ6WBTN")).toBeNull();
    expect(reportedPath("/admin/users")).toBeNull();
    expect(reportedPath("/try/football-1")).toBe("/try/football-1");
    expect(reportedPath("/try/football-1/r/2-1-78")).toBe("/try/football-1");
  });

  it("reads ?from= as a source and drops every other parameter", () => {
    const at = (search: string) =>
      analytics.reportedLocation("https://playakwaan.com", "/try", search);
    expect(at("?from=x&email=a@b.c")).toBe(
      "https://playakwaan.com/try?utm_source=x&utm_medium=social",
    );
    expect(at("?from=x&utm_source=newsletter")).toBe(
      "https://playakwaan.com/try?utm_source=newsletter",
    );
    expect(at("?from=nobody")).toBe("https://playakwaan.com/try");
  });
});

describe("loading", () => {
  it("holds events until the first page, with ads denied first", () => {
    analytics.trackEvent("demo_start", { pack: "games-1" });
    expect(window.dataLayer).toBeUndefined();
    analytics.trackPage("/try", "?from=x");
    analytics.trackPage("/", "");
    expect(scripts()).toHaveLength(1);
    const calls = sent();
    const at = (name: string) =>
      calls.findIndex((call) => call[0] === name || call[1] === name);
    expect(at("consent")).toBeLessThan(at("config"));
    expect(calls[at("consent")]![2]).toMatchObject({ ad_storage: "denied" });
    expect(at("page_view")).toBeLessThan(at("demo_start"));
    expect(calls.filter((call) => call[1] === "page_view")).toHaveLength(2);
  });

  // Google's tag sends a page_view of its own when `js` runs, and only a `set`
  // made before it stops that: the same option in `config` is too late.
  it("turns Google's own page view and ad signals off before `js`", () => {
    analytics.trackPage("/faq", "");
    const calls = sent();
    const js = calls.findIndex((call) => call[0] === "js");
    const setBefore = Object.assign(
      {},
      ...calls
        .slice(0, js)
        .filter((call) => call[0] === "set")
        .map((call) => call[1]),
    );
    expect(js).toBeGreaterThan(0);
    expect(setBefore).toMatchObject({
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: `${window.location.origin}/faq`,
    });
    expect(calls.filter((call) => call[1] === "page_view")).toHaveLength(1);
  });

  it("does nothing without an id", () => {
    vi.stubEnv("NEXT_PUBLIC_GA_ID", "");
    analytics.trackPage("/", "");
    analytics.trackEvent("login");
    expect(window.dataLayer).toBeUndefined();
    expect(scripts()).toHaveLength(0);
  });

  it("goes silent on a page that is not reported, and comes back after", () => {
    const muted = () => Reflect.get(window, "ga-disable-G-TEST123");
    analytics.trackPage("/", "");
    expect(muted()).toBe(false);
    analytics.trackPage("/join/live-session/YQ6WBTN", "");
    expect(muted()).toBe(true);
    expect(sent().filter((call) => call[1] === "page_view")).toHaveLength(1);
    analytics.trackPage("/", "");
    expect(muted()).toBe(false);
    analytics.disableAnalytics();
    expect(muted()).toBe(true);
  });

  it("counts nothing for the team", () => {
    analytics.trackEvent("login");
    analytics.disableAnalytics();
    analytics.trackPage("/", "");
    expect(window.dataLayer).toBeUndefined();
    expect(scripts()).toHaveLength(0);
  });
});
