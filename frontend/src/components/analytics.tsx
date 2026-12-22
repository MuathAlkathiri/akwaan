"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { disableAnalytics, trackPage } from "@/lib/analytics";

/** Reports each page to Google Analytics once it is known who is looking. */
export function Analytics() {
  const pathname = usePathname();
  const { isAdmin, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (isAdmin) disableAnalytics();
    else trackPage(pathname, window.location.search);
  }, [pathname, isAdmin, isLoading]);

  return null;
}
