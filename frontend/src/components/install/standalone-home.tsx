"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useStandalone } from "./install-store";

/**
 * A guest's phone screens carry no site header. In a browser that is on
 * purpose; in the installed window there is no Back and no address bar, so
 * these give the way home there, and only there.
 */
export function StandaloneHomeLink({ className }: { className?: string }) {
  if (!useStandalone()) return null;
  return (
    <Link
      href="/"
      data-testid="standalone-home"
      className={cn(
        "mx-auto flex min-h-11 flex-none items-center justify-center px-4 text-[17px] underline",
        className,
      )}
    >
      الرئيسية
    </Link>
  );
}

/** The same way home, on a logo that is otherwise only a picture. */
export function StandaloneHomeLogo({ children }: { children: ReactNode }) {
  if (!useStandalone()) return <>{children}</>;
  return (
    <Link href="/" data-testid="standalone-home">
      {children}
    </Link>
  );
}
