/**
 * Google Analytics, for the marketing funnel and nothing else: which post
 * brought someone, and how far they went (demo, sign in, Match opened, Match
 * finished).
 *
 * Off unless `NEXT_PUBLIC_GA_ID` is set, which is done for production alone, so
 * local work and previews never reach the numbers. What leaves the browser is
 * an event's name and the public page it happened on: no name, email, account
 * id, room code or gift code. Losing it costs a count, never the game.
 */
export type AnalyticsEvent =
  | "demo_cta_click"
  | "demo_start"
  | "demo_complete"
  | "demo_share"
  | "demo_to_game"
  | "play_now_click"
  | "login"
  | "gift_code_redeemed"
  | "match_created"
  | "match_completed";

type Params = Record<string, string | number | boolean>;

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/** Short `?from=` links (see `solo-trial/track.ts`), as GA names a source. */
const FROM: Record<string, { source: string; medium: string }> = {
  x: { source: "x", medium: "social" },
  snap: { source: "snapchat", medium: "social" },
  tiktok: { source: "tiktok", medium: "social" },
  instagram: { source: "instagram", medium: "social" },
  whatsapp: { source: "whatsapp", medium: "social" },
  friends: { source: "friends", medium: "referral" },
};
const UTM = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
];

let state: "waiting" | "on" | "off" = "waiting";
let waiting: Array<[AnalyticsEvent, Params]> = [];

const measurementId = () => process.env.NEXT_PUBLIC_GA_ID?.trim() ?? "";

/**
 * The page as it is reported, or null where nothing is: the admin, development
 * benches, and players' phones. A Match's own address carries its session id,
 * so every Match reports as one page.
 */
export function reportedPath(pathname: string): string | null {
  if (/^\/(admin|dev|join|live-sessions)(\/|$)/.test(pathname)) return null;
  if (/^\/matches\/(?!new(\/|$))[^/]+/.test(pathname)) return "/matches/room";
  // A shared result opens the trial it came from; its score is not a page.
  return pathname.replace(/^(\/try\/[^/]+)\/r\/.*$/, "$1");
}

/** The address with only what says where the visitor came from. */
export function reportedLocation(
  origin: string,
  path: string,
  search: string,
): string {
  const given = new URLSearchParams(search);
  const kept = new URLSearchParams();
  for (const key of UTM) {
    const value = given.get(key);
    if (value) kept.set(key, value);
  }
  const from = FROM[given.get("from") ?? ""];
  if (from && !kept.has("utm_source")) {
    kept.set("utm_source", from.source);
    kept.set("utm_medium", from.medium);
  }
  const query = kept.toString();
  return `${origin}${path}${query ? `?${query}` : ""}`;
}

/** Another site's address, or nothing: our own can carry a room code. */
function reportedReferrer(): string {
  try {
    const { origin } = new URL(document.referrer);
    return origin === window.location.origin ? "" : document.referrer;
  } catch {
    return "";
  }
}

// gtag.js reads the `arguments` object itself; a plain array is ignored.
function gtag(..._args: unknown[]): void {
  window.dataLayer = window.dataLayer ?? [];
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

/**
 * Google's own switch. The script stays in the page once loaded and sends some
 * things by itself, so leaving for a page that is not reported turns it off.
 */
function mute(muted: boolean): void {
  const id = measurementId();
  if (id) Reflect.set(window, `ga-disable-${id}`, muted);
}

function load(id: string): void {
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "granted",
  });
  const options = {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  };
  // Before `js`, which is when Google's tag configures itself and sends a
  // page_view of its own. Given only in `config`, this comes too late and the
  // first page is counted twice.
  gtag("set", options);
  gtag("js", new Date());
  gtag("config", id, options);
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);
}

/** Reports a page, starting GA on the first one worth reporting. */
export function trackPage(pathname: string, search: string): void {
  const id = measurementId();
  if (!id) return disableAnalytics();
  if (state === "off") return;
  const path = reportedPath(pathname);
  mute(!path);
  if (!path) return;
  // Set, not only sent: every later event carries this address, never the
  // browser's own.
  gtag("set", {
    page_location: reportedLocation(window.location.origin, path, search),
    page_referrer: reportedReferrer(),
  });
  if (state === "waiting") {
    load(id);
    state = "on";
  }
  gtag("event", "page_view");
  for (const [event, params] of waiting) gtag("event", event, params);
  waiting = [];
}

/** For the team's own visits, which are not visitors. */
export function disableAnalytics(): void {
  state = "off";
  waiting = [];
  mute(true);
}

/** Counts one step. Held until the first page is reported. */
export function trackEvent(event: AnalyticsEvent, params: Params = {}): void {
  if (typeof window === "undefined" || state === "off") return;
  if (state === "on") gtag("event", event, params);
  else if (waiting.length < 20) waiting.push([event, params]);
}
