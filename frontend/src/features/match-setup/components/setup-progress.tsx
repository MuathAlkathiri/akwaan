"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  SCOPES_PER_OCCURRENCE,
  isOccurrenceComplete,
  occurrenceLabel,
  type MatchSetupDraft,
} from "../state/match-setup-draft";

/**
 * Where the host is in the three occurrences.
 *
 * Each step is its own entry even when two occurrences share a World, because the
 * occurrences are independent — the second Anime is not a repeat of the first, it
 * is a different four Scopes and a different four board positions.
 */
export function SetupProgress({
  draft,
  onEditWorld,
}: {
  draft: MatchSetupDraft;
  onEditWorld: (occurrenceIndex: number) => void;
}) {
  const configuring = draft.activeStep === "world" || draft.activeStep === "scopes";
  return (
    <ol
      aria-label="محطات الإعداد"
      className="m-0 flex list-none flex-wrap gap-2 p-0"
      data-testid="setup-progress"
    >
      {draft.occurrences.map((occurrence) => {
        const complete = isOccurrenceComplete(occurrence);
        const active =
          configuring &&
          occurrence.occurrenceIndex === draft.activeOccurrenceIndex;
        const reachable = complete || active;
        return (
          <li key={occurrence.occurrenceIndex}>
            <button
              type="button"
              disabled={!reachable}
              aria-current={active ? "step" : undefined}
              onClick={() => onEditWorld(occurrence.occurrenceIndex)}
              className={cn(
                "inline-flex items-center gap-2 min-h-11 rounded-full px-5 py-2 text-small font-bold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold-deep)] disabled:cursor-not-allowed",
                active
                  ? "bg-[var(--look-gold)] text-[color:var(--look-ink)]"
                  : complete
                    ? "bg-[var(--look-surface-3)] text-white hover:bg-[var(--look-edge)]"
                    : "bg-[var(--look-surface)] text-[color:var(--look-lavender)]",
              )}
            >
              {complete && <Check className="h-4 w-4" aria-hidden />}
              {occurrenceLabel(occurrence.occurrenceIndex)}
              <span className="akwaan-numeral opacity-70">
                {occurrence.selectedScopeIds.length}/{SCOPES_PER_OCCURRENCE}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
