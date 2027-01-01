"use client";

import { usePathname } from "next/navigation";
import { Header } from "./header";
import { Footer } from "./footer";
import { Toaster } from "@/components/ui/sonner";
import { AkwaanBackground } from "@/components/akwaan/akwaan-background";
import { cn } from "@/lib/utils";
import { MATCH_SETUP_ROUTE } from "@/features/match-setup";
import { useHostScale } from "./use-host-scale";

/**
 * The player journey: home, a World, and the Match itself. These screens own their
 * own surface edge to edge, so the shell neither wraps them in the page container
 * nor paints anything behind them.
 */
export function isJourneyPath(pathname: string) {
  return (
    pathname === "/" ||
    // One World, chosen on the home page's own wheel.
    pathname === "/mini" ||
    pathname.startsWith("/worlds") ||
    isMatchPath(pathname)
  );
}

/**
 * The admin area brings its own frame (a navy sidebar in place of the site
 * header), so the site shell steps aside there entirely: no header, no footer,
 * no page container.
 */
export function isAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

export function isAuthPath(pathname: string) {
  return pathname === "/login";
}

/**
 * The public pages drawn edge to edge (batch 8): مبارياتي, الأسعار and the
 * login. Each opens on its own banner of rays under the header, so the shell
 * neither pads them nor paints its backdrop behind them.
 */
export function isPublicPagePath(pathname: string) {
  return pathname === "/matches" || pathname === "/shop" || isAuthPath(pathname);
}

/**
 * The How to Play walkthrough, which lays out edge to edge like the journey
 * screens rather than sitting in the standard page container.
 */
export function isStoryPath(pathname: string) {
  return pathname === "/how-to-play";
}

/**
 * The solo trial at `/try` and the bomb at `/bomb`: a small game on one phone
 * that fills the screen, so it stands without the site's header, footer or
 * backdrop.
 */
export function isTrialPath(pathname: string) {
  return ["/try", "/bomb", "/voice-test"].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

/** Development-only fullscreen tutorial preview surface. */
export function isFullscreenTutorialPreviewPath(pathname: string) {
  return pathname.startsWith("/dev/explainer/");
}

/**
 * Whether this route belongs to the player-facing visual environment.
 *
 * Standard player pages all consume the same shell-owned environment. Admin and
 * paired/live gameplay surfaces keep their purpose-built canvases.
 *
 * It is deliberately absent from three places. Admin is a tool, not a room. A
 * paired phone is held at arm's length and gains nothing from a background it
 * cannot see, while an rAF loop on it would cost battery for a whole Match. And
 * the retired classic game keeps its own look.
 */
export function hasCosmicBackground(pathname: string) {
  if (
    isPublicPagePath(pathname) ||
    isTrialPath(pathname) ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/join/") ||
    isFarPath(pathname) ||
    pathname.startsWith("/live-sessions/")
  ) {
    return false;
  }
  return true;
}

/** A far friend's link: what they choose, and their copy of the TV. */
export function isFarPath(pathname: string) {
  return pathname.startsWith("/far/");
}

/**
 * Surfaces that own their whole screen: a Match, and a paired phone.
 *
 * Both are game surfaces rather than pages of a website. A phone in particular
 * must never be offered "دخول / حساب جديد" — its player has no account and is
 * mid-Match; site chrome there is an invitation to leave the game.
 */
export function isMatchPath(pathname: string) {
  // `/matches/new` is the setup wizard, not a Match: it is an ordinary page with
  // site chrome, and a host who lands there has not started anything yet.
  return (
    (pathname.startsWith("/matches/") && pathname !== MATCH_SETUP_ROUTE) ||
    pathname.startsWith("/join/") ||
    isFarPath(pathname) ||
    isHostScreensBenchPath(pathname)
  );
}

export function isHostMatchPath(pathname: string) {
  return (
    (pathname.startsWith("/matches/") && pathname !== MATCH_SETUP_ROUTE) ||
    isHostScreensBenchPath(pathname)
  );
}

/**
 * The development bench that renders the host's Match screens from fixtures
 * (`app/dev/host-screens`). It is laid out exactly like a Match.
 */
export function isHostScreensBenchPath(pathname: string) {
  return pathname.startsWith("/dev/host-screens");
}

export function Layout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isJourney = isJourneyPath(pathname);
  const isMatch = isMatchPath(pathname);
  const isHostMatch = isHostMatchPath(pathname);
  const isPairedMatch = pathname.startsWith("/join/") || isFarPath(pathname);
  const isAuth = isAuthPath(pathname);
  const isFullscreenTutorialPreview = isFullscreenTutorialPreviewPath(pathname);
  const isAdmin = isAdminPath(pathname);
  const isTrial = isTrialPath(pathname);
  // Host screens are drawn to the size of the room's screen.
  useHostScale(pathname);
  // The retired identity painted a dark purple canvas behind every authenticated
  // player screen. Akwaan is one warm room: the surface comes from the tokens, and
  // nothing paints over it.
  const isPublicPage = isPublicPagePath(pathname);
  const bare =
    isJourney ||
    isMatch ||
    isPublicPage ||
    isAdmin ||
    isTrial ||
    isStoryPath(pathname);
  const hasBackground = hasCosmicBackground(pathname);
  const hasPageArtwork = hasBackground;

  return (
    <div
      className={cn(
        // Under the host zoom 100vh is more than one screen; divide it back.
        "relative flex min-h-[calc(100vh/var(--host-zoom,1))] flex-col",
        // The trial is as tall as the visible screen; 100vh would let a phone's
        // address bar add a strip to scroll.
        isTrial && "min-h-[100dvh]",
        hasPageArtwork && "isolate bg-white",
      )}
    >
      {hasPageArtwork && <AkwaanBackground />}
      {/* The live Match renders its own header HUD from inside the session (so the
          score can reach it); the shell supplies the header everywhere else. */}
      {!isAdmin &&
        !isTrial &&
        !isPairedMatch &&
        !isHostMatch &&
        !isFullscreenTutorialPreview && <Header merged={hasPageArtwork} />}
      <main
        data-testid="app-main"
        className={cn(
          "relative z-10 flex-1",
          // A page drawn edge to edge fills what is between the bars.
          "has-[[data-site-page]]:flex has-[[data-site-page]]:flex-col",
          isPublicPage && "flex flex-col",
          isAdmin
            ? "min-h-screen"
            : !isPairedMatch &&
                !isTrial &&
                "min-h-[calc(100vh/var(--host-zoom,1)_-_5.5rem)]",
        )}
      >
        {bare ? (
          children
        ) : (
          <div className="container py-8 has-[[data-site-page]]:contents md:py-12">
            {children}
          </div>
        )}
      </main>
      {/* The footer belongs to the website, not to a game surface: a live Match
          and a paired phone own their whole screen, and the login page is a
          single focused card. */}
      {!isAuth &&
        !isAdmin &&
        !isTrial &&
        !isPairedMatch &&
        !isHostMatch &&
        !isFullscreenTutorialPreview && <Footer />}
      <Toaster />
    </div>
  );
}
