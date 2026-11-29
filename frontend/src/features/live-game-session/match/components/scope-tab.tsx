import { cn } from "@/lib/utils";
import type { GameplayRuntimeSnapshot } from "../../model";

/** The Scope name a runtime carries, or nothing worth drawing. */
export function runtimeScopeName(
  runtime: Pick<GameplayRuntimeSnapshot, "scope"> | null | undefined,
): string | undefined {
  const name = runtime?.scope?.name?.trim();
  return name ? name : undefined;
}

/**
 * What a card needs to carry the tab: something to position it against, room
 * above for the half that rides over the border, and room inside for the half
 * that sits within it. Nothing at all without a Scope — the card is then exactly
 * as it was, with no space kept for a tab that is not there.
 *
 * One place for these numbers, because the tab is drawn on two kinds of card:
 * the shared `ChallengeFrame`, and the cards a few mechanics draw for
 * themselves on the shared screen.
 */
export function scopeHostClass(
  scope: string | undefined,
  compact = false,
): string | undefined {
  if (!scope) return undefined;
  return compact ? "relative mt-3 pt-8" : "relative mt-4 pt-10 sm:pt-11";
}

/**
 * Which Scope this question came from, stamped on the challenge card's top edge.
 *
 * Context for the question, not a footnote to it: the same sentence has
 * different right answers in different Scopes, so it has to be caught at a
 * glance before the question is read. It is a sticker on the card's border,
 * not a row of its own, so it costs the page no height — the approved design
 * («بادج السكوب أ — التبويب»).
 *
 * Purple and not gold: gold means a point. The purple is a step darker than
 * the logo's, because white text on the logo purple falls just short of 4.5:1.
 *
 * One line, always: «دوري أبطال أوروبا» is the long case, and it fits whole on
 * a phone with room to spare. The cap and ellipsis are a safety net for a name
 * no Scope has, so a typo in admin cannot push the tab off the card.
 * Positioned by the card it sits on, which takes `scopeHostClass`.
 */
export function ScopeTab({
  name,
  compact = false,
}: {
  /** Nothing to stamp draws nothing, so a card can render this unconditionally. */
  name: string | undefined;
  compact?: boolean;
}) {
  if (!name) return null;
  return (
    <p
      data-testid="scope-tab"
      aria-label={`السكوب: ${name}`}
      className={cn(
        "absolute z-10 m-0 inline-flex max-w-[calc(100%-2rem)] items-center whitespace-nowrap rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[#6A4FC9] font-display font-extrabold text-white",
        compact
          ? "-top-5 right-4 h-10 gap-2 px-4 text-[17px] shadow-[3px_4px_0_hsl(var(--brand-navy))]"
          : "-top-[30px] right-11 h-[60px] gap-3 px-[26px] text-[26px] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
      )}
    >
      <OrbitMark className={compact ? "size-[19px]" : "size-7"} />
      <span className="min-w-0 truncate">{name}</span>
    </p>
  );
}

/** A Scope orbits its World: a planet and its ring, in the tab's own white. */
function OrbitMark({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      className={cn("block flex-none", className)}
    >
      <circle cx="12" cy="12" r="4.6" fill="currentColor" />
      <ellipse cx="12" cy="12" rx="10.4" ry="4" transform="rotate(-22 12 12)" />
    </svg>
  );
}
