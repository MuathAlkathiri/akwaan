"use client";

import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type FocusEvent,
  type RefObject,
} from "react";
import { cn } from "@/lib/utils";
import type { PlayableScope } from "../types";

/** The pale brand gold a chosen capsule is filled with. */
export const CHOSEN_FILL = "#F6E3B4";

/**
 * One Scope on the orbit: the Akwaan star disc in the Scope's colour, and its
 * name.
 *
 * Every Scope gets the same mark; only the disc's colour changes. That is the
 * whole point of the design: no Scope waits for artwork, and no artwork needs
 * rights cleared.
 */
export function ScopeCapsule({
  scope,
  tint,
  selected,
  disabled,
  onToggle,
  onFocus,
  className,
  style,
}: {
  scope: PlayableScope;
  /** From `scopeTint`, by the Scope's place in its World. */
  tint: string;
  selected: boolean;
  disabled: boolean;
  onToggle: (scopeId: string) => void;
  onFocus?: (event: FocusEvent<HTMLButtonElement>) => void;
  className?: string;
  style?: CSSProperties;
}) {
  const nameRef = useRef<HTMLSpanElement>(null);
  useFitText(nameRef, scope.name);
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={scope.name}
      // The fifth pick is refused, not queued: the same rule as the list.
      disabled={disabled}
      aria-disabled={disabled || undefined}
      data-testid="scope-capsule"
      onClick={() => onToggle(scope.id)}
      onFocus={onFocus}
      className={cn(
        "relative flex h-24 w-[11.75rem] flex-col items-center justify-center gap-1 rounded-[18px] border-[3px] border-[hsl(var(--brand-navy))] text-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[hsl(var(--brand-purple))] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 enabled:hover:-translate-y-0.5 enabled:active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:transform-none",
        selected ? "bg-[#F6E3B4]" : "bg-white",
        className,
      )}
      style={style}
    >
      {selected && (
        <span
          aria-hidden="true"
          className="akwaan-soft-pop absolute -left-2.5 -top-2.5 grid size-6 place-items-center rounded-full border-2 border-white bg-[hsl(var(--brand-navy))]"
        >
          <svg width="12" height="12" viewBox="0 0 12 12">
            <path
              d="M2 6.5 L5 9 L10 3"
              fill="none"
              stroke={CHOSEN_FILL}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      )}
      <StarDisc color={tint} />
      {/* One line, always whole: sized for three words, and stepped down
          only for a name longer than that. Never cut off with an ellipsis. */}
      <span
        ref={nameRef}
        className="block w-full overflow-hidden whitespace-nowrap px-2.5 text-center font-display text-body font-black leading-snug"
      >
        {scope.name}
      </span>
    </button>
  );
}

/**
 * Steps the font down until the text fits its box on one line. A no-op where
 * nothing is laid out (tests) and for any name that already fits.
 */
export function useFitText(
  ref: RefObject<HTMLElement | null>,
  text: string,
) {
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.style.fontSize = "";
    let size = parseFloat(getComputedStyle(element).fontSize) || 16;
    while (element.scrollWidth > element.clientWidth && size > 11) {
      size -= 0.5;
      element.style.fontSize = `${size}px`;
    }
  }, [ref, text]);
}

/** The Akwaan four-point star on a coloured disc, with its solid shadow. */
export function StarDisc({
  color,
  size = 42,
}: {
  color: string;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      data-testid="scope-star-disc"
      data-tint={color}
      width={size}
      height={(size * 44) / 42}
      viewBox="0 0 42 44"
      className="shrink-0"
    >
      <circle cx="21" cy="23.5" r="19" fill="hsl(var(--brand-navy))" />
      <circle
        cx="21"
        cy="20"
        r="18"
        fill={color}
        stroke="hsl(var(--brand-navy))"
        strokeWidth="2.5"
      />
      <path
        d="M21 7 Q22.5 18.5 34 20 Q22.5 21.5 21 33 Q19.5 21.5 8 20 Q19.5 18.5 21 7Z"
        fill="hsl(var(--brand-navy))"
      />
      <circle cx="30" cy="10.5" r="2.2" fill="#FFFFFF" />
    </svg>
  );
}
