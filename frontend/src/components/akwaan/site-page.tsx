import type { ReactNode } from "react";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import { cn } from "@/lib/utils";

/**
 * A page of the site between its header and its footer: the look's lit
 * charcoal, edge to edge and at least as tall as the screen. The shell sees
 * `data-site-page` and drops its own padding around it, so a page needs no
 * entry in the shell's lists of paths (a missing page has no path to list).
 */
export function SitePage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <LookStage
      data-site-page=""
      className={cn(look.betweenBars, "flex flex-1 flex-col", className)}
    >
      {children}
    </LookStage>
  );
}
