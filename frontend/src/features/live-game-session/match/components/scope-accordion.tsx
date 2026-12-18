"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type Phase = "first-turn" | "later";

const storageKey = (matchId: string, occurrenceIndex: number) =>
  `akwaan:board-scopes:${matchId}:${occurrenceIndex}`;

function readStored(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Whether one World's card is open, for the length of a Match.
 *
 * Everything starts open, so the room meets its Scopes on the first turn. The
 * first finished challenge closes every card once; from there each card is its
 * own. A choice is stored with the phase it was made in, which is the whole
 * rule: a choice from the first turn stops counting when that turn is over.
 * Stored because the board leaves the screen while a challenge is played.
 */
function useCardOpen(matchId: string, occurrenceIndex: number, phase: Phase) {
  const key = storageKey(matchId, occurrenceIndex);
  const [stored, setStored] = useState(() => readStored(key));
  const open =
    stored === `${phase}:open` ||
    (stored !== `${phase}:closed` && phase === "first-turn");
  const toggle = () => {
    const next = `${phase}:${open ? "closed" : "open"}`;
    setStored(next);
    try {
      window.sessionStorage.setItem(key, next);
    } catch {
      // Storage can be blocked; the card still works until the board leaves.
    }
  };
  return [open, toggle] as const;
}

/**
 * A World's name, and its Scopes folded under it. Laptop board only.
 *
 * A closed list is invisible rather than gone: it keeps its height, two-line
 * names included, so opening or closing a card moves nothing on the screen.
 * The three Worlds share one grid row, which reserves the tallest for all.
 */
export function ScopeAccordion({
  matchId,
  occurrenceIndex,
  worldName,
  scopes,
  firstTurn,
}: {
  matchId: string;
  occurrenceIndex: number;
  worldName: string;
  scopes: { scopeId: string; name: string }[];
  /** No challenge of the Match has been finished yet. */
  firstTurn: boolean;
}) {
  const listId = useId();
  const [open, toggle] = useCardOpen(
    matchId,
    occurrenceIndex,
    firstTurn ? "first-turn" : "later",
  );
  return (
    <div
      data-testid={`world-scopes-card-${occurrenceIndex}`}
      className="mt-1.5 w-[calc(100%-24px)] max-w-[390px] text-[hsl(var(--brand-navy))]"
    >
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={toggle}
          className={cn(
            "flex min-h-[52px] w-full items-center justify-between gap-2.5 rounded-t-[18px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-lobby-card-2 px-4 py-1 text-white shadow-[5px_6px_0_hsl(var(--lobby-shadow-1))] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[hsl(var(--brand-purple))]",
            !open && "rounded-b-[18px]",
          )}
        >
          <span className="font-display text-start text-lead font-extrabold">
            {worldName}
          </span>
          <span className="flex shrink-0 items-center gap-2.5 font-body text-body font-medium">
            {scopes.length} نطاقات
            <span
              aria-hidden
              className={cn(
                "grid size-[30px] place-items-center rounded-full border-2 border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))] transition-transform motion-reduce:transition-none",
                open && "rotate-180",
              )}
            >
              <ChevronDown className="size-[18px]" />
            </span>
          </span>
        </button>
      </h2>
      <ul
        id={listId}
        data-testid={`world-scopes-${occurrenceIndex}`}
        aria-label="النطاقات"
        className={cn(
          "relative grid grid-cols-2 gap-[1.5px] overflow-hidden rounded-b-[18px] border-[2.5px] border-t-0 border-[hsl(var(--brand-navy))] bg-lobby-line shadow-[5px_6px_0_hsl(var(--lobby-shadow-1))]",
          !open && "invisible",
        )}
      >
        {scopes.map((scope) => (
          <li
            key={scope.scopeId}
            className="grid min-w-0 place-items-center bg-white px-2.5 py-1.5 text-center text-body font-medium leading-5 [overflow-wrap:anywhere]"
          >
            <bdi>{scope.name || scope.scopeId}</bdi>
          </li>
        ))}
      </ul>
    </div>
  );
}
