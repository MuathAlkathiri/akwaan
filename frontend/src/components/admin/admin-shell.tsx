"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

import { useAuth } from "@/components/auth/auth-provider";
import {
  adminNavigation,
  isAdminNavigationActive,
  REVIEW_INBOX_HREF,
} from "@/config/admin-navigation";
import { useInboxCount } from "@/features/content-engine-review/use-inbox-count";
import { cn } from "@/lib/utils";

/**
 * The frame every admin page sits in: a fixed navy sidebar at the start edge in
 * place of the site header, and a quiet lavender room for the page itself.
 *
 * The site header, footer and the matches-balance chip do not appear here; the
 * admin is a work tool, not a page of the website. Below the large breakpoint
 * the sidebar folds into a top bar whose menu button opens the same links.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-brand-canvas text-brand-navy lg:flex-row">
      <aside className="hidden w-[248px] shrink-0 lg:block">
        <div className="sticky top-0 flex h-screen flex-col gap-6 bg-brand-navy px-4 py-6 text-white">
          <AdminBrand />
          {/* The links scroll on their own so the footer (back to the site,
              logout) always stays on screen, however many links there are. */}
          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
            <AdminNavLinks />
          </div>
          <AdminSidebarFooter />
        </div>
      </aside>

      <div className="sticky top-0 z-30 bg-brand-navy text-white lg:hidden">
        <div className="flex h-16 items-center justify-between gap-3 px-4">
          <AdminBrand compact />
          <button
            type="button"
            aria-label={menuOpen ? "إغلاق قائمة الإدارة" : "فتح قائمة الإدارة"}
            aria-expanded={menuOpen}
            aria-controls="admin-mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
            className="grid size-11 place-items-center rounded-[10px] text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-gold"
          >
            {menuOpen ? (
              <X className="size-5" aria-hidden />
            ) : (
              <Menu className="size-5" aria-hidden />
            )}
          </button>
        </div>
        {menuOpen && (
          <div
            id="admin-mobile-navigation"
            className="flex max-h-[calc(100dvh-4rem)] flex-col gap-4 overflow-y-auto border-t border-brand-sidebar-line px-4 pb-4 pt-3"
          >
            <AdminNavLinks onNavigate={() => setMenuOpen(false)} />
            <AdminSidebarFooter onNavigate={() => setMenuOpen(false)} />
          </div>
        )}
      </div>

      <main
        data-testid="admin-main"
        className="min-w-0 flex-1 px-4 pb-12 pt-6 sm:px-6 lg:px-9 lg:pt-8"
      >
        {children}
      </main>
    </div>
  );
}

function AdminBrand({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        "flex gap-2",
        compact ? "flex-row items-center" : "flex-col px-2",
      )}
    >
      <Link
        href="/admin"
        aria-label="أكوان - لوحة التحكم"
        className={cn(
          "relative block self-start overflow-hidden",
          compact ? "h-10 w-[60px]" : "h-12 w-[73px]",
        )}
      >
        <Image
          src="/brand/logo-header-dark.svg"
          alt=""
          fill
          priority
          sizes="73px"
          className="object-contain"
        />
      </Link>
      <span className="self-start rounded-full bg-brand-purple px-2.5 py-0.5 text-caption font-bold text-white">
        الإدارة
      </span>
    </div>
  );
}

function AdminNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="الإدارة" className="flex flex-col gap-1">
      {adminNavigation.map((item) => {
        const active = isAdminNavigationActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-12 items-center rounded-xl px-4 text-body transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold",
              active
                ? "bg-brand-gold font-bold text-brand-navy"
                : "font-medium text-white hover:bg-white/10",
            )}
          >
            {item.label}
            {item.href === REVIEW_INBOX_HREF && <InboxCount />}
          </Link>
        );
      })}
    </nav>
  );
}

/** How many questions wait; nothing at zero, while loading or on an error. */
function InboxCount() {
  const count = useInboxCount();
  if (!count) return null;
  return (
    <span className="ms-auto rounded-full bg-white px-2 text-small font-bold text-brand-navy">
      {count}
    </span>
  );
}

function AdminSidebarFooter({ onNavigate }: { onNavigate?: () => void }) {
  const { logout } = useAuth();
  const itemClass =
    "flex min-h-11 w-full items-center rounded-xl px-4 text-body text-brand-sidebar-ink transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-gold";

  return (
    <div className="mt-auto flex shrink-0 flex-col gap-1 border-t border-brand-sidebar-line pt-3">
      <Link href="/" onClick={onNavigate} className={itemClass}>
        الرجوع للموقع
      </Link>
      <button
        type="button"
        onClick={() => {
          onNavigate?.();
          logout();
        }}
        className={cn(itemClass, "text-start")}
      >
        خروج
      </button>
    </div>
  );
}
