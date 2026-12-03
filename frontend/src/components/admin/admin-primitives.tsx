"use client";

import {
  forwardRef,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils";

/* ── Page header ────────────────────────────────────────────────────────── */

/**
 * Every admin page opens the same way: a 32px Kufi title, one grey line under
 * it (a summary or a path), and the page's primary action at the opposite end.
 */
export function AdminPageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "mb-6 flex flex-wrap items-end justify-between gap-4",
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="font-display text-[32px] font-black leading-[1.4] text-brand-navy">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-0.5 text-[15px] text-brand-slate">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </header>
  );
}

/* ── Buttons ────────────────────────────────────────────────────────────── */

export type AdminButtonVariant = "primary" | "secondary" | "destructive";

const buttonVariants: Record<AdminButtonVariant, string> = {
  // Gold is the screen's one primary action.
  primary: "bg-brand-gold font-extrabold hover:bg-brand-gold/85",
  secondary: "bg-white font-bold hover:bg-brand-lavender",
  // Destructive actions are a coral fill with navy line and text — never a
  // red text link.
  destructive: "bg-brand-coral font-bold hover:bg-brand-coral/85",
};

export const AdminButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: AdminButtonVariant;
    size?: "md" | "sm";
  }
>(function AdminButton(
  { variant = "secondary", size = "md", className, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border-2 border-brand-navy text-brand-navy transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple disabled:cursor-not-allowed disabled:opacity-50",
        size === "md" ? "min-h-[46px] px-5 text-[15px]" : "min-h-11 px-4 text-sm",
        buttonVariants[variant],
        className,
      )}
      {...props}
    />
  );
});

/* ── Status chips ───────────────────────────────────────────────────────── */

/**
 * One set of status chips for the whole admin.
 *
 * - `active`   navy: نشط
 * - `neutral`  lavender: مسودة، موقوف، waiting with no verdict yet
 * - `ready`    mint fill: جاهز، مقبول
 * - `failed`   coral fill: غير جاهز، منتهي، فشل، مرفوض
 * - `pending`  pale gold: in progress, and review warnings
 *
 * Mint and coral follow the product rule: a vivid fill with navy text and a
 * navy line, never green or red text. The label is always words, never a raw
 * value — the caller maps its own values to Arabic.
 */
export type AdminStatusTone =
  | "active"
  | "neutral"
  | "ready"
  | "failed"
  | "pending";

const chipTones: Record<AdminStatusTone, string> = {
  active: "bg-brand-navy text-white",
  neutral: "bg-brand-wash text-brand-plum",
  ready: "bg-brand-mint text-brand-navy shadow-[inset_0_0_0_1.5px_hsl(var(--brand-navy))]",
  failed: "bg-brand-coral text-brand-navy shadow-[inset_0_0_0_1.5px_hsl(var(--brand-navy))]",
  pending: "bg-brand-gold-tint text-brand-bronze",
};

export function AdminStatusChip({
  tone,
  className,
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone: AdminStatusTone }) {
  return (
    <span
      data-tone={tone}
      className={cn(
        "inline-flex min-h-6 items-center whitespace-nowrap rounded-full px-2.5 text-xs font-bold",
        chipTones[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

/* ── Surfaces ───────────────────────────────────────────────────────────── */

/** A white card with a 2px navy line and no shadow: the admin's one surface. */
export function AdminCard({
  className,
  ...props
}: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        "rounded-2xl border-2 border-brand-navy bg-white p-[18px] sm:px-[22px]",
        className,
      )}
      {...props}
    />
  );
}

/**
 * A failed load or action, in place of the content it could not show: the
 * coral tint with a navy line and navy text, and a coral-filled retry.
 */
export function AdminErrorBanner({
  message,
  retryLabel = "حاول مرة ثانية",
  onRetry,
  className,
}: {
  message: ReactNode;
  retryLabel?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-brand-navy bg-brand-coral-tint px-[18px] py-3.5 text-[15px] font-bold text-brand-navy",
        className,
      )}
    >
      <span>{message}</span>
      {onRetry && (
        <AdminButton variant="destructive" size="sm" onClick={onRetry}>
          {retryLabel}
        </AdminButton>
      )}
    </div>
  );
}

/**
 * Technical identifiers that must stay reachable (a model name, an id, a raw
 * stage) but are not for everyday reading: folded away, in monospace, LTR.
 */
export function AdminTechnicalDetails({
  items,
  summary = "تفاصيل تقنية",
  className,
}: {
  items: Array<{ label: string; value: ReactNode }>;
  summary?: string;
  className?: string;
}) {
  return (
    <details
      className={cn(
        "group rounded-xl border-2 border-brand-navy bg-white text-brand-navy",
        className,
      )}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-bold [&::-webkit-details-marker]:hidden">
        {summary}
        <span
          aria-hidden
          className="text-brand-slate transition-transform group-open:rotate-180"
        >
          ▾
        </span>
      </summary>
      <dl className="grid gap-3 border-t border-brand-mist px-4 py-3">
        {items.map((item) => (
          <div key={item.label} className="grid gap-0.5">
            <dt className="text-xs font-semibold text-brand-slate">
              {item.label}
            </dt>
            <dd
              dir="ltr"
              className="break-all text-start font-mono text-[13px]"
            >
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

/** An identifier shown inline: monospace, left to right. */
export function AdminMono({
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      dir="ltr"
      className={cn("inline-block font-mono font-bold", className)}
      {...props}
    />
  );
}

/* ── Master–detail ──────────────────────────────────────────────────────── */

/**
 * The standard for anything with a list and its details: a narrow list card
 * (340–400px) beside a detail card. Stacks on narrow screens.
 */
export function AdminMasterDetail({
  list,
  detail,
  className,
}: {
  list: ReactNode;
  detail: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid items-start gap-5 lg:grid-cols-[minmax(340px,380px)_minmax(0,1fr)]",
        className,
      )}
    >
      <div className="min-w-0">{list}</div>
      <div className="min-w-0">{detail}</div>
    </div>
  );
}

/** A row in a master list. The selected row is lavender with a navy line. */
export const AdminListRow = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }
>(function AdminListRow({ selected = false, className, type = "button", ...props }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "flex w-full flex-col gap-1 rounded-xl border-2 px-3.5 py-3 text-start text-brand-navy transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple",
        selected
          ? "border-brand-navy bg-brand-lavender"
          : "border-transparent hover:bg-brand-lavender/60",
        className,
      )}
      {...props}
    />
  );
});
