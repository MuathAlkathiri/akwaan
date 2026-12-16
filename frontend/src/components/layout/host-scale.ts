/**
 * Host screens drawn to the size of the room's screen.
 *
 * Every host surface — home, a World, Match setup, the waiting room, the board,
 * each challenge and the results — was tuned on a laptop. Mirrored to a
 * television the same layout came out small, and the owner had to set the
 * browser to 150% before the back row could read it. Around 400 sizes in these
 * screens are written in px, so `rem` scaling cannot reach them; CSS `zoom` on
 * the page does, the way the browser's own zoom does, but chosen from the
 * screen rather than by hand.
 *
 * The page is laid out as if the screen were the reference size and then
 * drawn at the screen's real size: `scale = min(width / REF_W, height / REF_H)`.
 * A television gets the laptop's layout, larger; a small laptop gets it a
 * little smaller. `FitStage` then fits a Match stage inside that, exactly as it
 * did on the laptop — the two zooms multiply, and because the region FitStage
 * measures is already in reference-sized px, it lands on the same zoom it
 * chose on the laptop.
 *
 * Phones (below `md`) and admin are left alone: a phone is held at arm's
 * length and has its own layout, and admin is a tool, not a room.
 *
 * Zoom multiplies viewport units too (`100vh` under a zoom of 2 is two screens
 * tall), so the page exposes `--host-zoom` and viewport-relative sizes on host
 * screens are written as `calc(100dvh / var(--host-zoom, 1))`. Everywhere else
 * the variable is unset and the fallback of 1 changes nothing.
 */

/**
 * The laptop the host screens were designed on, as a viewport.
 *
 * 1440 wide, and 16:9 of that tall. A 1440×900 laptop shows about 1440×800 of
 * page under the browser's own bars, so a reference height of 900 would have
 * shrunk the very screen everything was tuned on by about 12%, and a
 * television in a window (1920×~970) would have come out at 1.08 rather than
 * near the 1.33–1.5 the owner had to set by hand. With 810, a full-screen
 * 1080p television is exactly 4/3 and the design laptop stays at about 1.
 */
export const HOST_SCALE_REFERENCE_WIDTH = 1440;
export const HOST_SCALE_REFERENCE_HEIGHT = 810;
/** Below this the laptop's layout is too small to read; it scrolls instead. */
export const HOST_SCALE_MIN = 0.8;
/** Past this a 4K screen would draw single words the size of a poster. */
export const HOST_SCALE_MAX = 2.5;
/** The `md` breakpoint: narrower than this is a phone, which never scales. */
export const HOST_SCALE_MIN_VIEWPORT_WIDTH = 768;

/** The zoom for a viewport of `width × height` CSS px. */
export function hostScaleFor(width: number, height: number): number {
  if (!(width > 0) || !(height > 0)) return 1;
  if (width < HOST_SCALE_MIN_VIEWPORT_WIDTH) return 1;
  const raw = Math.min(
    width / HOST_SCALE_REFERENCE_WIDTH,
    height / HOST_SCALE_REFERENCE_HEIGHT,
  );
  const clamped = Math.min(HOST_SCALE_MAX, Math.max(HOST_SCALE_MIN, raw));
  // Two decimals: finer steps are noise from scrollbars and browser bars.
  return Math.round(clamped * 100) / 100;
}

/**
 * Whether a route is a host surface: something the room watches on the
 * shared screen.
 *
 * Home and the World pages (the journey into a Match), Match setup, the Match
 * itself, and the shared-screen view. Not admin, not a paired phone (`/join`),
 * and not the website's reading pages (FAQ, terms, shop, login), which are
 * read up close.
 */
export function isHostScalePath(pathname: string): boolean {
  if (pathname === "/") return true;
  if (pathname === "/worlds" || pathname.startsWith("/worlds/")) return true;
  if (pathname === "/matches" || pathname.startsWith("/matches/")) return true;
  if (/^\/live-sessions\/[^/]+\/screen\/?$/.test(pathname)) return true;
  // The development bench that renders every host screen for review.
  if (pathname.startsWith("/dev/host-screens")) return true;
  return false;
}

/** The zoom for `pathname` on a `width × height` viewport. */
export function hostScaleForPath(
  pathname: string,
  width: number,
  height: number,
): number {
  return isHostScalePath(pathname) ? hostScaleFor(width, height) : 1;
}

/** Writes `scale` onto `body`, or clears it when it is 1. */
export function applyHostScale(body: HTMLElement, scale: number): void {
  if (scale === 1) {
    body.style.removeProperty("zoom");
    body.style.removeProperty("--host-zoom");
    delete body.dataset.hostScale;
    return;
  }
  body.style.setProperty("zoom", String(scale));
  body.style.setProperty("--host-zoom", String(scale));
  body.dataset.hostScale = scale.toFixed(2);
}

/**
 * The same rule as a script that runs before the first paint, so a television
 * never shows one frame at the laptop's size before React takes over. Built
 * from the functions above so the two can never disagree.
 */
export function hostScaleBootScript(): string {
  return `(function(){try{var R=${JSON.stringify({
    w: HOST_SCALE_REFERENCE_WIDTH,
    h: HOST_SCALE_REFERENCE_HEIGHT,
    min: HOST_SCALE_MIN,
    max: HOST_SCALE_MAX,
    phone: HOST_SCALE_MIN_VIEWPORT_WIDTH,
  })};var p=location.pathname,w=innerWidth,h=innerHeight;var host=p==="/"||p==="/worlds"||p.indexOf("/worlds/")===0||p==="/matches"||p.indexOf("/matches/")===0||/^\\/live-sessions\\/[^/]+\\/screen\\/?$/.test(p)||p.indexOf("/dev/host-screens")===0;if(!host||w<R.phone||!(h>0))return;var s=Math.min(R.max,Math.max(R.min,Math.min(w/R.w,h/R.h)));s=Math.round(s*100)/100;if(s===1)return;var b=document.body;b.style.setProperty("zoom",String(s));b.style.setProperty("--host-zoom",String(s));b.dataset.hostScale=s.toFixed(2);}catch(e){}})();`;
}

/**
 * The zoom an element is drawn at, all ancestors included: the factor between
 * its own px (`offsetWidth`, `style.left`) and screen px (`clientX`,
 * `getBoundingClientRect`). 1 where the browser cannot say.
 */
export function cssZoomOf(element: Element | null | undefined): number {
  const zoom = (element as { currentCSSZoom?: number } | null | undefined)
    ?.currentCSSZoom;
  return typeof zoom === "number" && zoom > 0 ? zoom : 1;
}
