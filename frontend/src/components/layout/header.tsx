"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-provider";
import { TokenChip } from "@/components/layout/token-chip";
import { LaunchBadge } from "@/features/entitlements/components/launch-badge";
import { cssZoomOf } from "./host-scale";

/** Worlds are the primary destination; everything else hangs off them. The
 *  public nav mirrors the approved Pencil homepage design. */
const userNavItems = [
  { label: "الرئيسية", href: "/" },
  { label: "كيف تلعب", href: "/how-to-play" },
  { label: "العوالم", href: "/#worlds" },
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

function SiteHeader({ merged }: { merged: boolean }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAdmin, isAuthenticated, logout } = useAuth();
  const isLoginPage = pathname === "/login";
  // The site header is the website's nav for everyone, admins included. The
  // admin's own links live in the admin sidebar; here an admin gets only the way
  // back into it.
  const visibleItems = [
    ...userNavItems,
    ...(isAuthenticated && !isAdmin
      ? [{ label: "مبارياتي", href: "/matches" }]
      : []),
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
            "relative whitespace-nowrap px-1 py-2.5 text-body text-[hsl(var(--brand-navy)/.72)] transition-colors duration-200 hover:text-[hsl(var(--brand-navy))] max-lg:flex max-lg:min-h-11 max-lg:items-center after:origin-center after:transition-transform after:duration-200 before:transition-[opacity,transform] before:duration-200",
            isActive &&
              "font-bold text-[hsl(var(--brand-navy))] after:absolute after:-bottom-0.5 after:left-1/2 after:h-px after:w-12 after:-translate-x-1/2 after:scale-x-100 after:bg-[hsl(var(--brand-navy)/.7)] before:absolute before:bottom-[-3px] before:left-1/2 before:z-10 before:size-1.5 before:-translate-x-1/2 before:scale-100 before:rounded-full before:bg-[hsl(var(--brand-gold))] before:opacity-100",
          )}
        >
          {item.label}
        </Link>
      );
    });

  // One header, one surface. It shares the page canvas instead of floating in a
  // second card, so the brand, navigation and Home content read as one system.
  return (
    <header
      className={cn(
        "sticky top-0 z-20 w-full shrink-0 bg-white",
        merged
          ? "border-b border-[hsl(var(--brand-navy)/.08)]"
          : "border-b border-border/60",
      )}
    >
      <div className="relative mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:h-[84px] lg:px-20">
        <div className="relative flex shrink-0 items-center">
          <Link
            href="/"
            className="relative block h-14 w-28 overflow-hidden sm:h-16 sm:w-36"
            aria-label="أكوان - الرئيسية"
          >
            <Image
              src="/brand/logo-header.svg"
              alt="أكوان"
              fill
              priority
              sizes="(min-width: 640px) 144px, 128px"
              className="object-contain"
            />
          </Link>
          {/* Out of the row's flow, so it never moves the nav. Beside the logo
              where there is room; on phones, and where the nav first appears,
              the row is full, so it hangs from the logo's foot instead. */}
          <LaunchBadge className="absolute start-1 top-[calc(100%-0.25rem)] sm:start-full sm:top-1/2 sm:ms-1 sm:-translate-y-1/2 lg:start-4 lg:top-[calc(100%-0.25rem)] lg:ms-0 lg:translate-y-0 xl:start-full xl:top-1/2 xl:ms-1 xl:-translate-y-1/2" />
        </div>

        <nav className="hidden items-center gap-6 lg:flex lg:gap-8 xl:gap-10">
          {navItems()}
        </nav>

        <div className="flex min-w-28 shrink-0 items-center justify-end gap-1.5 sm:min-w-36 sm:gap-3">
          {/* Matches left, and the door to more: the code field lives in the
              panel it opens, so it shows on phones too, as a compact chip. */}
          <TokenChip />
          <button
            type="button"
            aria-label={
              mobileOpen ? "إغلاق قائمة التنقل" : "فتح قائمة التنقل"
            }
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileOpen((open) => !open)}
            className="grid size-11 place-items-center rounded-full text-[hsl(var(--brand-navy))] transition-colors hover:bg-[hsl(var(--brand-navy)/.06)] lg:hidden"
          >
            {mobileOpen ? (
              <X className="size-5" aria-hidden />
            ) : (
              <Menu className="size-5" aria-hidden />
            )}
          </button>
          {isAuthenticated ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              className="min-h-11 text-muted-foreground hover:text-primary"
            >
              خروج
            </Button>
          ) : isLoginPage ? null : (
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center rounded-2xl bg-[hsl(var(--brand-navy))] px-3 py-2.5 text-small font-bold text-white shadow-[0px_5px_12px_0px_#1A183D1A] outline outline-1 -outline-offset-1 outline-[hsl(var(--brand-navy))] transition-colors hover:bg-[hsl(var(--brand-navy)/.92)] sm:px-5"
            >
              تسجيل الدخول
            </Link>
          )}
        </div>

        {mobileOpen && (
          <nav
            id="mobile-navigation"
            className="absolute inset-x-3 top-[calc(100%_-_2px)] grid gap-1 rounded-2xl border border-[hsl(var(--brand-navy)/.08)] bg-white p-3 text-right shadow-[0_18px_42px_-24px_rgba(24,16,54,.32)] lg:hidden"
          >
            {navItems(true)}
            {isAuthenticated && !isAdmin ? (
              // The chip is hidden on this width, so the menu carries the way
              // to buy. It goes to the shop page rather than opening the panel:
              // a panel inside a dropdown on a phone is a box inside a box.
              <Link
                href="/shop"
                onClick={() => setMobileOpen(false)}
                className="relative flex min-h-11 items-center whitespace-nowrap px-1 py-2 text-body font-bold text-[hsl(var(--brand-navy))]"
              >
                زد مبارياتك
              </Link>
            ) : null}
          </nav>
        )}
      </div>
    </header>
  );
}
