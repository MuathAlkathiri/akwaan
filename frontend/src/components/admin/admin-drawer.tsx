"use client";

import {
  forwardRef,
  useId,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { AlertDialog, Dialog } from "radix-ui";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";
import { AdminButton } from "./admin-primitives";

/**
 * The one form pattern in the admin: every add or edit opens as a side drawer,
 * never a centred modal.
 *
 * A full-height 600px panel at the end edge over a dimmed page, in three fixed
 * zones — a header (title, what is being edited, close), a scrolling body of
 * numbered sections, and a footer that never scrolls away: cancel and the gold
 * primary action at one end, a destructive action at the far end.
 *
 * Focus is trapped inside; Esc, the close button, a click on the dimmed page and
 * "إلغاء" all close it — and when `dirty`, they first ask before throwing away
 * unsaved changes.
 */
export interface AdminDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  /** What is being edited: "القنبلة", "عالم الأغاني", the user. */
  subject?: ReactNode;
  children: ReactNode;
  /** The gold primary action. With `onSubmit` it should be `type="submit"`. */
  primaryAction?: ReactNode;
  /** A coral destructive action, placed at the far end of the footer. */
  destructiveAction?: ReactNode;
  cancelLabel?: string;
  /** Whether closing now would lose edits. */
  dirty?: boolean;
  /** Wraps the drawer in a form, so Enter and a submit button work. */
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  className?: string;
}

export function AdminDrawer({
  open,
  onOpenChange,
  title,
  subject,
  children,
  primaryAction,
  destructiveAction,
  cancelLabel = "إلغاء",
  dirty = false,
  onSubmit,
  className,
}: AdminDrawerProps) {
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  const requestClose = () => {
    if (dirty) {
      setConfirmingDiscard(true);
      return;
    }
    onOpenChange(false);
  };

  const panel = (
    <>
      <header className="flex shrink-0 items-center justify-between gap-3 border-b-2 border-brand-navy px-5 py-5 sm:px-7">
        <div className="min-w-0">
          <Dialog.Title className="font-display text-[22px] font-extrabold leading-snug text-brand-navy">
            {title}
          </Dialog.Title>
          {subject ? (
            <Dialog.Description className="text-sm text-brand-slate">
              {subject}
            </Dialog.Description>
          ) : null}
        </div>
        <button
          type="button"
          aria-label="إغلاق"
          onClick={requestClose}
          className="grid size-11 shrink-0 place-items-center rounded-[10px] border-2 border-brand-navy bg-white text-brand-navy hover:bg-brand-lavender focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple"
        >
          <X className="size-5" aria-hidden />
        </button>
      </header>

      <div
        data-testid="admin-drawer-body"
        className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 sm:px-7"
      >
        {children}
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t-2 border-brand-navy bg-brand-canvas px-5 py-4 sm:px-7">
        <div className="flex flex-wrap items-center gap-2.5">
          {primaryAction}
          <AdminButton onClick={requestClose}>{cancelLabel}</AdminButton>
        </div>
        {destructiveAction && (
          <div className="flex items-center">{destructiveAction}</div>
        )}
      </footer>
    </>
  );

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next: boolean) =>
        next ? onOpenChange(true) : requestClose()
      }
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-brand-navy/45" />
        <Dialog.Content
          dir="rtl"
          // No subject, no description: say so rather than repeat the title.
          {...(subject ? {} : { "aria-describedby": undefined })}
          className={cn(
            "fixed inset-y-0 end-0 z-50 flex w-full max-w-[600px] flex-col border-s-[3px] border-brand-navy bg-white font-body text-brand-navy outline-none",
            className,
          )}
        >
          {onSubmit ? (
            <form
              onSubmit={onSubmit}
              className="flex min-h-0 flex-1 flex-col"
            >
              {panel}
            </form>
          ) : (
            panel
          )}
        </Dialog.Content>
      </Dialog.Portal>

      <AlertDialog.Root
        open={confirmingDiscard}
        onOpenChange={setConfirmingDiscard}
      >
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-[60] bg-brand-navy/30" />
          <AlertDialog.Content
            dir="rtl"
            className="fixed left-1/2 top-1/2 z-[60] w-[calc(100%-32px)] max-w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 border-brand-navy bg-white p-6 text-brand-navy"
          >
            <AlertDialog.Title className="font-display text-lg font-extrabold">
              تتجاهل التعديلات؟
            </AlertDialog.Title>
            <AlertDialog.Description className="mt-1.5 text-[15px] text-brand-slate">
              فيه تعديلات ما انحفظت. إذا سكّرت الحين بتروح.
            </AlertDialog.Description>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <AlertDialog.Cancel asChild>
                <AdminButton variant="primary">ارجع للتعديل</AdminButton>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <AdminButton
                  variant="destructive"
                  onClick={() => onOpenChange(false)}
                >
                  تجاهلها وسكّر
                </AdminButton>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </Dialog.Root>
  );
}

/* ── Inside the drawer ──────────────────────────────────────────────────── */

/** A numbered section with a clear title. */
export function AdminDrawerSection({
  number,
  title,
  children,
  className,
}: {
  number: number;
  title: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "flex flex-col gap-3.5 border-t border-brand-mist py-5 first:border-t-0",
        className,
      )}
    >
      <h3 className="flex items-center gap-2.5 font-display text-[17px] font-extrabold">
        <span
          aria-hidden
          className="inline-flex size-[26px] items-center justify-center rounded-full bg-brand-navy font-body text-[13px] text-white"
        >
          {number}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}

/** Short fields pair up in two columns; everything else is full width. */
export function AdminFieldGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-3.5 sm:grid-cols-2", className)}>
      {children}
    </div>
  );
}

/**
 * A field: the label above, help in small grey text under it. The control is
 * passed as a render function so it gets the ids that tie them together.
 */
export function AdminField({
  label,
  help,
  error,
  children,
  className,
}: {
  label: ReactNode;
  help?: ReactNode;
  error?: ReactNode;
  children: (ids: { id: string; describedBy?: string }) => ReactNode;
  className?: string;
}) {
  const id = useId();
  const helpId = help ? `${id}-help` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [helpId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      {children({ id, describedBy })}
      {help && (
        <span id={helpId} className="text-[13px] leading-relaxed text-brand-slate">
          {help}
        </span>
      )}
      {error && (
        <span
          id={errorId}
          className="self-start rounded-lg border-2 border-brand-navy bg-brand-coral-tint px-2.5 py-1 text-[13px] font-bold"
        >
          {error}
        </span>
      )}
    </div>
  );
}

export const adminInputClass =
  "w-full min-h-[46px] rounded-[10px] border-2 border-brand-navy bg-white px-3.5 text-[15px] text-brand-navy placeholder:text-brand-slate/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple disabled:cursor-not-allowed disabled:opacity-60";

export const AdminInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(function AdminInput({ className, ...props }, ref) {
  return <input ref={ref} className={cn(adminInputClass, className)} {...props} />;
});

export const AdminTextarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function AdminTextarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(adminInputClass, "min-h-24 py-2.5 leading-relaxed", className)}
      {...props}
    />
  );
});

/** A list always shows a value or a placeholder; never a bare empty box. */
export const AdminSelect = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & { placeholder?: string }
>(function AdminSelect({ className, placeholder, children, ...props }, ref) {
  return (
    <select ref={ref} className={cn(adminInputClass, className)} {...props}>
      {placeholder !== undefined && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}
      {children}
    </select>
  );
});

/**
 * A value that cannot be changed here. Not a disabled field: a lavender box
 * with a dashed line, and "· ثابت" beside the label.
 */
export function AdminReadonlyValue({
  label,
  children,
  className,
}: {
  label: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span className="text-sm font-bold">
        {label}{" "}
        <span className="font-medium text-brand-slate">· ثابت</span>
      </span>
      <div className="flex min-h-[46px] items-center rounded-[10px] border border-dashed border-brand-plum bg-brand-lavender px-3.5 text-[15px]">
        {children}
      </div>
    </div>
  );
}

/** Two to four choices as segmented buttons; the chosen one is gold. */
export function AdminSegmented<Value extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: Array<{ value: Value; label: ReactNode; disabled?: boolean }>;
  value: Value;
  onChange: (value: Value) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("flex gap-2", className)}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "min-h-[46px] flex-1 rounded-[10px] border-2 border-brand-navy px-3 text-[15px] font-bold text-brand-navy transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple disabled:cursor-not-allowed disabled:opacity-50",
              selected ? "bg-brand-gold" : "bg-white hover:bg-brand-lavender",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** The live consequence of a value: "الرصيد بعد الحفظ: 2 مباراة". */
export function AdminResultLine({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      aria-live="polite"
      className={cn(
        "rounded-[10px] border border-dashed border-brand-plum bg-brand-lavender px-3.5 py-3 text-[15px] font-semibold",
        className,
      )}
    >
      {children}
    </div>
  );
}
