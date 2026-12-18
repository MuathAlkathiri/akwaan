"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Pencil, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Mirrors the server's TEAM_NAME_MAX_LENGTH. */
export const TEAM_NAME_MAX_LENGTH = 20;

/**
 * A team's name with a pencil beside it. Every team starts as «الفريق الأول» /
 * «الفريق الثاني»; the pencil turns the name into a field the host can type a
 * new one into. Enter or ✓ saves, Escape or ✕ puts it back.
 */
export function TeamNameEditor({
  teamId,
  name,
  disabled,
  onRename,
  wrap = false,
}: {
  teamId: string;
  name: string;
  disabled?: boolean;
  onRename: (name: string) => void;
  /** Break a long name onto a second line instead of cutting it. */
  wrap?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editing) setDraft(name);
  }, [editing, name]);
  useEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);

  const trimmed = draft.trim().replace(/\s+/g, " ");
  const valid =
    trimmed.length > 0 && [...trimmed].length <= TEAM_NAME_MAX_LENGTH;

  const save = () => {
    if (!valid) return;
    if (trimmed !== name) onRename(trimmed);
    setEditing(false);
  };

  if (!editing) {
    return (
      <span className="inline-flex min-w-0 items-center gap-2">
        <span
          className={wrap ? "min-w-0 text-balance break-words" : "truncate"}
          data-testid={`team-name-${teamId}`}
        >
          {name}
        </span>
        <button
          type="button"
          data-testid={`team-name-edit-${teamId}`}
          aria-label={`غيّر اسم ${name}`}
          disabled={disabled}
          onClick={() => setEditing(true)}
          className="grid size-11 shrink-0 place-items-center rounded-full text-brand-slate hover:bg-brand-mist hover:text-[hsl(var(--brand-navy))] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[hsl(var(--brand-purple))] disabled:opacity-40"
        >
          <Pencil className="size-5" aria-hidden />
        </button>
      </span>
    );
  }

  return (
    <form
      className="inline-flex min-w-0 items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <input
        ref={input}
        data-testid={`team-name-input-${teamId}`}
        aria-label="اسم الفريق"
        value={draft}
        maxLength={TEAM_NAME_MAX_LENGTH + 10}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setEditing(false);
        }}
        className={cn(
          "min-h-[48px] w-full min-w-0 max-w-[14rem] rounded-[14px] border-[3px] bg-white px-3 font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[hsl(var(--brand-purple))]",
          valid
            ? "border-[hsl(var(--brand-navy))]"
            : "border-[hsl(var(--destructive))]",
        )}
      />
      <button
        type="submit"
        data-testid={`team-name-save-${teamId}`}
        aria-label="احفظ الاسم"
        disabled={!valid}
        className="grid size-11 shrink-0 place-items-center rounded-full bg-[hsl(var(--brand-navy))] text-white disabled:opacity-40"
      >
        <Check className="size-5" aria-hidden />
      </button>
      <button
        type="button"
        aria-label="إلغاء"
        onClick={() => setEditing(false)}
        className="grid size-11 shrink-0 place-items-center rounded-full text-brand-slate hover:bg-brand-mist"
      >
        <X className="size-5" aria-hidden />
      </button>
    </form>
  );
}
