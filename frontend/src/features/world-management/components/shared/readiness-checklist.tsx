"use client";

import { cn } from "@/lib/utils";
import {
  toReadinessChecklist,
  type ReadinessCheckState,
} from "../../utils/readiness.util";
import type { ReadinessReport } from "../../types";

/** Fills, never coloured text: mint done, pale gold warning, coral missing. */
const STATE_STYLE: Record<
  ReadinessCheckState,
  { mark: string; className: string; label: string }
> = {
  ok: {
    mark: "✓",
    className: "bg-brand-mint shadow-[inset_0_0_0_1.5px_hsl(var(--brand-navy))]",
    label: "مكتمل",
  },
  warning: { mark: "!", className: "bg-brand-gold-tint text-brand-bronze", label: "تنبيه" },
  blocker: {
    mark: "!",
    className: "bg-brand-coral shadow-[inset_0_0_0_1.5px_hsl(var(--brand-navy))]",
    label: "ناقص",
  },
};

/**
 * What is still missing, item by item.
 *
 * The badge says a record needs review; this says exactly why. Every entry is a
 * real rule the backend reported, so the list never claims a problem the server
 * did not find, and a fully ready record shows one satisfied line instead of an
 * empty gap.
 */
export function ReadinessChecklist({
  report,
  satisfiedText,
  className,
}: {
  report: ReadinessReport | undefined;
  satisfiedText?: string;
  className?: string;
}) {
  const checks = toReadinessChecklist(report, satisfiedText);

  return (
    <ul
      aria-label="متطلبات الجاهزية"
      className={cn("space-y-1", className)}
    >
      {checks.map((check) => {
        const style = STATE_STYLE[check.state];
        return (
          <li
            key={check.code}
            data-check-state={check.state}
            className="flex items-start gap-1.5 text-caption leading-ui"
          >
            <span
              role="img"
              aria-label={style.label}
              className={cn(
                "mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full text-caption font-bold text-brand-navy",
                style.className,
              )}
            >
              {style.mark}
            </span>
            <span
              className={
                check.state === "ok" ? "text-brand-slate" : undefined
              }
            >
              {check.text}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
