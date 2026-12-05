"use client";

import { useId, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

import {
  ANSWER_AUTOCOMPLETE_MIN_CHARS,
  type AnswerChoice,
  matchAnswerChoices,
  normalizeForMatch,
} from "./match-answer-choices";

const FIELD =
  "min-h-[60px] w-full min-w-0 rounded-2xl border-[3px] border-[hsl(var(--brand-navy))] bg-white px-4 text-center text-lead font-bold text-[hsl(var(--brand-navy))] placeholder:text-brand-dash focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[hsl(var(--brand-gold))] disabled:opacity-60";

/**
 * A typed answer picked from a suggestion pool (answer autocomplete).
 *
 * Generic: any challenge whose question projects a pool renders this in place
 * of `AnswerEntry` and submits `{ answerKey: selected.key }`. The player types
 * at least two letters, sees up to five names, and must pick one; until then
 * there is nothing to submit. Combobox/listbox semantics, so it works by tap
 * and by keyboard (arrows, Enter, Escape).
 */
export function AnswerAutocompleteInput({
  choices,
  selected,
  onSelect,
  disabled = false,
  placeholder = "اكتب أول حرفين واختر",
  inputTestId,
  className,
}: {
  choices: readonly AnswerChoice[];
  selected: AnswerChoice | undefined;
  onSelect: (choice: AnswerChoice | undefined) => void;
  disabled?: boolean;
  placeholder?: string;
  inputTestId?: string;
  className?: string;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [typed, setTyped] = useState("");
  const [active, setActive] = useState(0);
  const matches = useMemo(
    () => matchAnswerChoices(typed, choices),
    [typed, choices],
  );
  const tooShort =
    Array.from(normalizeForMatch(typed)).length < ANSWER_AUTOCOMPLETE_MIN_CHARS;
  const open = !selected && !disabled && matches.length > 0;

  const choose = (choice: AnswerChoice) => {
    onSelect(choice);
    setTyped("");
    setActive(0);
  };

  if (selected) {
    return (
      <div
        className={cn("flex items-center gap-2.5", className)}
        data-testid="answer-autocomplete-chosen"
      >
        <p
          className={cn(
            FIELD,
            "flex items-center justify-center bg-[hsl(var(--brand-gold))]",
          )}
          aria-live="polite"
        >
          <bdi>{selected.label}</bdi>
        </p>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onSelect(undefined)}
          className="min-h-[60px] shrink-0 rounded-2xl border-[3px] border-[hsl(var(--brand-navy))] bg-white px-4 text-body font-extrabold text-[hsl(var(--brand-navy))] disabled:opacity-60"
          data-testid="answer-autocomplete-change"
        >
          غيّر
        </button>
      </div>
    );
  }

  return (
    <div className={cn("relative", className)}>
      <input
        type="text"
        role="combobox"
        aria-label="إجابتك"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        {...(open ? { "aria-activedescendant": `${id}-option-${active}` } : {})}
        autoComplete="off"
        value={typed}
        disabled={disabled}
        placeholder={placeholder}
        data-testid={inputTestId}
        onChange={(event) => {
          setTyped(event.target.value);
          setActive(0);
        }}
        onKeyDown={(event) => {
          if (!open) return;
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActive((index) => (index + 1) % matches.length);
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive((index) => (index - 1 + matches.length) % matches.length);
          } else if (event.key === "Enter") {
            event.preventDefault();
            const choice = matches[active];
            if (choice) choose(choice);
          } else if (event.key === "Escape") {
            event.preventDefault();
            setTyped("");
          }
        }}
        className={FIELD}
      />
      <ul
        id={listId}
        role="listbox"
        aria-label="اقتراحات"
        hidden={!open}
        className="mt-2 flex flex-col gap-1.5"
        data-testid="answer-autocomplete-list"
      >
        {matches.map((choice, index) => (
          <li
            key={choice.key}
            id={`${id}-option-${index}`}
            role="option"
            aria-selected={index === active}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => choose(choice)}
            className={cn(
              "flex min-h-[48px] cursor-pointer items-center justify-center rounded-2xl border-2 border-[hsl(var(--brand-navy))] px-4 text-body font-bold text-[hsl(var(--brand-navy))]",
              index === active ? "bg-brand-lavender" : "bg-white",
            )}
            data-testid="answer-autocomplete-option"
          >
            <bdi>{choice.label}</bdi>
          </li>
        ))}
      </ul>
      {!open && !tooShort && !disabled && (
        <p
          role="status"
          className="mt-2 text-small font-bold text-brand-slate"
          data-testid="answer-autocomplete-empty"
        >
          ما لقينا اسم يطابق — جرّب كتابة ثانية
        </p>
      )}
    </div>
  );
}
