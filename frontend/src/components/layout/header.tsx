"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { JoinByCodeLink } from "@/features/worlds/components/home/join-by-code-link";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/auth/auth-provider";
import { TokenChip } from "@/components/layout/token-chip";
import { LaunchBadge } from "@/features/entitlements/components/launch-badge";
import { cssZoomOf } from "./host-scale";

/** Worlds are the primary destination; everything else hangs off them. The
 *  public nav mirrors the approved Pencil homepage design. */
const userNavItems = [
  { label: "الرئيسية", href: "/" },
  { label: "العوالم", href: "/#worlds" },
  { label: "التحديات", href: "/#challenges" },
  { label: "كيف تلعب", href: "/how-to-play" },
  // Public on purpose: a visitor deciding whether to play, and the payment
  // gateway's reviewers, must see what it costs without an account.
  { label: "الأسعار", href: "/shop" },
];

/**
 * Glide to an on-page section instead of teleporting to it.
 *
 * A hash link inside the page the section lives on jumps instantly, which costs
 * the reader the sense of where the section sits relative to where they were.
 * Scrolling it into view keeps that, and updating the hash afterwards keeps the
 * URL shareable. Anything we cannot handle here — a different page, a section
 * that is not mounted, a reader who asked for less motion — falls through to the
 * browser's own navigation untouched.
 */
export function smoothScrollToHash(
  event: React.MouseEvent<HTMLAnchorElement>,
  href: string,
) {
  const [path, hash] = href.split("#");
  if (!hash) return;
  const samePage = (path || "/") === window.location.pathname;
  if (!samePage) return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  const target = document.getElementById(hash);
  if (!target) return;

  event.preventDefault();
  target.scrollIntoView({ behavior: "smooth", block: "start" });
  window.history.replaceState(null, "", `#${hash}`);
  holdAtTarget(target);
}

/**
 * Land where we aimed, and stay there while the page settles.
 *
 * The browser picks a scroll offset when the glide starts and animates to that
 * number. On a cold load the Worlds above the target are still resolving, so the
 * section slides up underneath the animation — on a phone, far enough to leave
 * its heading behind the sticky header. Worse, the last of that movement lands
 * after the scrolling has stopped, so a single correction on arrival is not
 * enough. We hold the section against its scroll margin until the page stops
 * moving, then let go.
 *
 * The reader always outranks us: the first scroll, wheel, touch or key of their
 * own ends the hold wherever they left it.
 */
function holdAtTarget(target: HTMLElement) {
  const SETTLE_MS = 1500;
  const deadline = performance.now() + SETTLE_MS;
  let arrived = false;
  let frame = 0;

  const release = () => {
    cancelAnimationFrame(frame);
    for (const type of ["wheel", "touchstart", "keydown"]) {
      window.removeEventListener(type, release);
    }
  };

  const tick = () => {
    // Nothing to correct until the glide itself has finished.
    if (!arrived) {
      frame = requestAnimationFrame(tick);
      return;
    }
    // The margin is in the page's own px; the rectangle is in screen px, which
    // differ by the host zoom on a host screen.
    const margin =
      (parseFloat(getComputedStyle(target).scrollMarginTop) || 0) *
      cssZoomOf(target);
    const drift = target.getBoundingClientRect().top - margin;
    // A drift wider than the viewport means we are no longer looking at the same
    // page we aimed at; leave it alone rather than yanking the reader back.
    if (Math.abs(drift) > 1 && Math.abs(drift) < window.innerHeight) {
      window.scrollBy({ top: drift, behavior: "instant" as ScrollBehavior });
    }
    if (performance.now() < deadline) {
      frame = requestAnimationFrame(tick);
    } else {
      release();
    }
  };

  for (const type of ["wheel", "touchstart", "keydown"]) {
    window.addEventListener(type, release, { passive: true });
  }
  const arrive = () => (arrived = true);
  if ("onscrollend" in window) {
    window.addEventListener("scrollend", arrive, { once: true });
  } else {
    // Safari has no scrollend yet: wait out a glide long enough to cross a page.
    setTimeout(arrive, 700);
  }
  frame = requestAnimationFrame(tick);
}

/**
 * One entry point, two surfaces. The site header carries navigation and the
 * account controls; the Match header is a compact HUD that carries the live
 * scoreboard. They are split so the Match bar never depends on the auth provider
 * (a live Match renders it inside the session, not the site shell) while the site
 * header keeps its existing behaviour untouched.
 */
export function Header({
  merged = false,
  variant = "default",
  hud,
  end,
  onNavy = false,
  boardRule = false,
}: {
  merged?: boolean;
  /**
   * Match bar only: the Match board, whose World panels start under the bar,
   * gets a 2.5px navy rule from 1024px. Phones keep the hairline.
   */
  boardRule?: boolean;
  variant?: "default" | "match";
  /**
   * Match bar only: the bar lies clear over the challenge lobby's page (white
   * with rays) instead of on its own white strip. Only its background changes.
   */
  onNavy?: boolean;
  /** Match bar only: a control at the far end, opposite the logo. */
  end?: React.ReactNode;
  /** The Match HUD (scoreboard) placed opposite the logo in Match mode. */
  hud?: React.ReactNode;
}) {
  if (variant === "match") {
    return (
      <MatchHeaderBar
        merged={merged}
        hud={hud}
        end={end}
        onNavy={onNavy}
        boardRule={boardRule}
      />
    );
  }
  return <SiteHeader merged={merged} />;
}

/**
 * Full-width Match bar: logo at one end, the two teams around `VS` in the
 * middle, one control at the other end. The two ends are the same width, so
 * the scoreboard sits in the true centre of the screen.
 */
function MatchHeaderBar({
  merged,
  hud,
  end,
  onNavy,
  boardRule,
}: {
  merged: boolean;
  hud?: React.ReactNode;
  end?: React.ReactNode;
  onNavy: boolean;
  boardRule: boolean;
}) {
  return (
    <header
      data-testid="match-header"
      data-on-navy={onNavy || undefined}
      className={cn(
        "sticky top-0 z-20 w-full shrink-0",
        onNavy
          ? "bg-transparent"
          : merged
            ? "border-b border-[hsl(var(--brand-navy)/.08)] bg-white"
            : "border-b border-border/60 bg-white",
        boardRule && !onNavy && "lg:border-b-[2.5px] lg:border-lobby-ink",
      )}
    >
      {/* Below 820px the scoreboard cannot share a row with the logo and the
          control (it overlapped them), so it takes its own row underneath. */}
      <div className="mx-auto flex min-h-16 max-w-[92rem] flex-wrap items-center gap-x-3 px-3 max-[819px]:py-2 min-[820px]:h-[4.5rem] min-[820px]:flex-nowrap sm:px-5 lg:px-8">
        {/* The two ends grow equally from nothing and the scoreboard keeps its
            own width, so the scoreboard stays in the true centre however wide
            the control end gets. */}
        <div className="shrink-0 min-[820px]:flex min-[820px]:min-w-28 min-[820px]:flex-1 min-[820px]:basis-0">
          <Link
            href="/"
            className="relative block h-10 w-20 shrink-0 overflow-hidden sm:h-12 sm:w-28"
            aria-label="أكوان - العودة للرئيسية"
          >
            <Image
              src="/brand/logo-header.svg"
              alt=""
              fill
              priority
              sizes="(min-width: 640px) 112px, 80px"
              className="object-contain"
            />
          </Link>
        </div>
        {hud ? (
          <div
            className="min-w-0 max-[819px]:order-last max-[819px]:basis-full min-[820px]:flex-initial"
            data-testid="match-hud-safe-area"
          >
            {hud}
          </div>
        ) : (
          <div className="flex-1" />
        )}
        <div className="flex min-w-20 shrink-0 justify-end max-[819px]:ms-auto sm:min-w-28 min-[820px]:flex-1 min-[820px]:basis-0">
          {end}
        </div>
      </div>
    </header>
  );
}

const FOCUS =
  "outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--look-gold)]";
/** A line of the phone's menu that is not one of the nav's own links. */
const MENU_ITEM = cn(
  "flex min-h-12 items-center whitespace-nowrap rounded-sm px-3 text-start text-[17px] font-bold text-white no-underline hover:text-[var(--look-gold)]",
  FOCUS,
);

function SiteHeader({ merged }: { merged: boolean }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAdmin, isAuthenticated, logout } = useAuth();
  const isLoginPage = pathname === "/login";
  // The site header is the website's nav for everyone, admins included. The
  // admin's own links live in the admin sidebar; here an admin gets only the way
  // back into it. «مبارياتي» shows signed out too, as the design draws it: it
  // asks for a sign-in and then opens.
  const visibleItems = [
    ...userNavItems,
    ...(!isAdmin ? [{ label: "مبارياتي", href: "/matches" }] : []),
    ...(isAdmin ? [{ label: "لوحة التحكم", href: "/admin" }] : []),
  ];
  const navItems = (closeOnNavigate = false) =>
    visibleItems.map((item) => {
      const itemPath = item.href.split("#")[0].split("?")[0] || "/";
      const isHashLink = item.href.includes("#");
      const isActive = !isHashLink && pathname === itemPath;

      return (
        <Link
          key={`${item.label}-${item.href}`}
          href={item.href}
          onClick={(event) => {
            if (closeOnNavigate) setMobileOpen(false);
            if (isHashLink) smoothScrollToHash(event, item.href);
          }}
          aria-current={isActive ? "page" : undefined}
          className={cn(
            "relative whitespace-nowrap rounded-sm border-b-2 border-transparent px-1 py-2 text-[17px] font-bold text-white no-underline transition-colors duration-200 hover:text-[var(--look-gold)] max-[1023px]:flex max-[1023px]:min-h-12 max-[1023px]:items-center max-[1023px]:px-3",
            FOCUS,
            isActive && "border-[var(--look-gold-deep)]",
          )}
        >
          {item.label}
        </Link>
      );
    });

  // One charcoal strip over every page of the site, the first of the new look's
  // grounds. Under 1024px the nav folds into the menu.
  return (
    <header
      data-testid="site-header"
      data-merged={merged || undefined}
      className={cn(
        "sticky top-0 z-20 w-full shrink-0 bg-[color:var(--look-page)] bg-[image:var(--look-grain)]",
        "text-white",
      )}
    >
      <div className="relative mx-auto box-border flex h-[66px] max-w-[1440px] items-center gap-3 px-[clamp(14px,4.6vw,64px)] font-body [@media(max-height:480px)]:h-[54px] min-[801px]:h-[76px]">
        <div className="relative flex shrink-0 items-center lg:me-6">
          <Link
            href="/"
            className={cn("relative block h-[44px] w-[68px] rounded-lg min-[801px]:h-[46px] min-[801px]:w-[72px]", FOCUS)}
            aria-label="أكوان - الرئيسية"
          >
            <Image
              src="/brand/logo-header-dark.svg"
              alt="أكوان"
              fill
              priority
              sizes="72px"
              className="object-contain"
            />
          </Link>
          {/* Out of the row's flow, so it never moves the nav: it hangs from
              the logo's foot. */}
          <LaunchBadge className="absolute start-1 top-[calc(100%-0.5rem)]" />
        </div>

        <nav
          aria-label="التنقل"
          className="hidden items-center gap-[clamp(12px,1.7vw,26px)] lg:flex"
        >
          {navItems()}
        </nav>

        <div className="ms-auto flex shrink-0 items-center justify-end gap-1.5 min-[380px]:gap-3">
          {/* Matches left, and the door to more: the code field lives in the
              panel it opens, so it shows on phones too. */}
          <TokenChip />
          <JoinByCodeLink
            className={cn(
              "inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3 pb-1 text-small font-extrabold text-[color:var(--look-gold)] no-underline shadow-[inset_0_0_0_2px_var(--look-gold)] transition-colors hover:bg-[var(--look-gold)] hover:text-[color:var(--look-ink)] min-[901px]:px-4 min-[901px]:text-base",
              // Signed in, a small phone's row belongs to the Matches left; the
              // menu holds this link too.
              isAuthenticated && "max-[519px]:hidden",
              FOCUS,
            )}
          />
          {isAuthenticated ? (
            <button
              type="button"
              onClick={logout}
              className={cn(
                "hidden min-h-11 rounded-sm px-1 text-base font-bold text-white/85 transition-colors hover:text-[var(--look-gold)] lg:inline-flex lg:items-center",
                FOCUS,
              )}
            >
              خروج
            </button>
          ) : isLoginPage ? null : (
            <Link
              href="/login"
              className={cn(
                "inline-flex min-h-11 items-center whitespace-nowrap rounded-sm px-1 text-small font-bold text-white no-underline transition-colors hover:text-[var(--look-gold)] min-[901px]:px-2 min-[901px]:text-[17px]",
                FOCUS,
              )}
            >
              تسجيل الدخول
            </Link>
          )}
          <button
            type="button"
            aria-label={
              mobileOpen ? "إغلاق قائمة التنقل" : "فتح قائمة التنقل"
            }
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileOpen((open) => !open)}
            className={cn("-me-2 grid size-11 shrink-0 place-items-center rounded-full text-white transition-colors hover:bg-white/10 lg:hidden", FOCUS)}
          >
            {mobileOpen ? (
              <X className="size-6" aria-hidden />
            ) : (
              <Menu className="size-6" strokeWidth={2.5} aria-hidden />
            )}
          </button>
        </div>

        {mobileOpen && (
          <nav
            id="mobile-navigation"
            className="absolute inset-x-3 top-full grid max-h-[calc(100dvh/var(--host-zoom,1)_-_5.5rem)] gap-0.5 overflow-y-auto rounded-2xl bg-[var(--look-surface-3)] p-2 text-right shadow-[0_18px_40px_rgb(0_0_0/0.45)] lg:hidden"
          >
            {navItems(true)}
            {isAuthenticated ? (
              <JoinByCodeLink
                onPress={() => setMobileOpen(false)}
                className={cn(MENU_ITEM, "min-[520px]:hidden")}
              />
            ) : null}
            {isAuthenticated && !isAdmin ? (
              // The chip opens a panel; inside a dropdown on a phone that is a
              // box inside a box, so the menu goes to the shop page instead.
              <Link
                href="/shop"
                onClick={() => setMobileOpen(false)}
                className={MENU_ITEM}
              >
                زد مبارياتك
              </Link>
            ) : null}
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className={cn(MENU_ITEM, "text-white/80")}
              >
                خروج
              </button>
            ) : null}
          </nav>
        )}
      </div>
    </header>
  );
}
