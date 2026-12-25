"use client";

import { useShopCatalogue } from "@/features/payments/api/shop";
import { cn } from "@/lib/utils";

/**
 * «إطلاق تجريبي», stuck beside the logo for as long as the launch runs.
 *
 * The server names the day the launch closes only while it is open, so that
 * is the whole question. Until it has answered, nothing shows.
 */
export function LaunchBadge({ className }: { className?: string }) {
  const { data: catalogue } = useShopCatalogue();
  if (!catalogue?.freeUntil) return null;
  return (
    <span
      data-testid="launch-badge"
      className={cn(
        "pointer-events-none whitespace-nowrap rounded-full bg-[var(--look-surface-3)] px-2.5 text-small font-bold text-[color:var(--look-gold)]",
        className,
      )}
    >
      إطلاق تجريبي
    </span>
  );
}
