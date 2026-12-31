/**
 * The pre-match setup draft.
 *
 * This is a *request being composed*, not a Match. Nothing here is authoritative:
 * the backend validates the whole configuration atomically when the host confirms,
 * and until then no session, no Match, and no gameplay state exists anywhere. That
 * is why this model is deliberately its own narrow shape rather than the Match
 * snapshot — a snapshot is something the server told us, and this is not.
 */


/** Roadmap 3: three World occurrences per Match. */
export const OCCURRENCE_COUNT = 3;
/** Each occurrence is played from exactly four Scopes. */
export const SCOPES_PER_OCCURRENCE = 4;
/** Three occurrences × four positions. */
export const BOARD_POSITION_COUNT = 12;

export type MatchSetupStep = "world" | "scopes";

export interface DraftOccurrence {
  occurrenceIndex: number;
  worldId: string | null;
  /** At most {@link SCOPES_PER_OCCURRENCE}; a fifth pick is refused, not queued. */
  selectedScopeIds: string[];
}

export interface MatchSetupDraft {
  occurrences: DraftOccurrence[];
  activeOccurrenceIndex: number;
  activeStep: MatchSetupStep;
  /** Set when the backend rejected a specific occurrence. */
  issue?: { occurrenceIndex?: number; message: string; code?: string };
}

export const OCCURRENCE_LABELS = [
  "العالم الأول",
  "العالم الثاني",
  "العالم الثالث",
] as const;

export function occurrenceLabel(occurrenceIndex: number): string {
  return OCCURRENCE_LABELS[occurrenceIndex] ?? `العالم ${occurrenceIndex + 1}`;
}

/** `count` is 1 for a mini match, which is one World long. */
export function createDraft(count = OCCURRENCE_COUNT): MatchSetupDraft {
  return {
    occurrences: Array.from({ length: count }, (_, index) => ({
      occurrenceIndex: index,
      worldId: null,
      selectedScopeIds: [],
    })),
    activeOccurrenceIndex: 0,
    activeStep: "world",
  };
}

export type MatchSetupAction =
  | { type: "choose-world"; occurrenceIndex: number; worldId: string }
  | { type: "toggle-scope"; occurrenceIndex: number; scopeId: string }
  | { type: "clear-occurrence"; occurrenceIndex: number }
  /** The four drawn for a World that was put in its place without any. */
  | { type: "fill-scopes"; worldId: string; scopeIds: string[] }
  /** Its Scopes will not do: keep the World and wait for another four. */
  | { type: "redraw-scopes"; occurrenceIndex: number; message: string }
  /** Four could not be drawn, so the World gives its place back. */
  | { type: "drop-world"; worldId: string; message: string }
  | { type: "edit-world"; occurrenceIndex: number }
  | { type: "confirm-scopes" }
  | { type: "back" }
  | { type: "report-issue"; occurrenceIndex?: number; message: string; code?: string }
  | { type: "clear-issue" }
  | { type: "restore"; draft: MatchSetupDraft }
  | { type: "reset" };

/** True once one occurrence names a World and exactly four Scopes. */
export function isOccurrenceComplete(occurrence: DraftOccurrence): boolean {
  return (
    Boolean(occurrence.worldId) &&
    occurrence.selectedScopeIds.length === SCOPES_PER_OCCURRENCE
  );
}

export function isDraftComplete(
  draft: MatchSetupDraft,
  count = OCCURRENCE_COUNT,
): boolean {
  return (
    draft.occurrences.length === count &&
    draft.occurrences.every(isOccurrenceComplete)
  );
}

export function completedOccurrenceCount(draft: MatchSetupDraft): number {
  return draft.occurrences.filter(isOccurrenceComplete).length;
}

export function selectedScopeTotal(draft: MatchSetupDraft): number {
  return draft.occurrences.reduce(
    (total, occurrence) => total + occurrence.selectedScopeIds.length,
    0,
  );
}

/** The first occurrence that is not finished, or undefined when all three are. */
export function firstIncompleteOccurrence(
  draft: MatchSetupDraft,
): DraftOccurrence | undefined {
  return draft.occurrences.find(
    (occurrence) => !isOccurrenceComplete(occurrence),
  );
}

/**
 * The payload the unified creation endpoint expects.
 *
 * Throws rather than sending a partial configuration: an incomplete draft is a
 * bug in the wizard's own gating, not something to let the network discover.
 */
export function toCreateUnifiedMatchRequest(draft: MatchSetupDraft): {
  occurrences: Array<{
    occurrenceIndex: number;
    worldId: string;
    selectedScopeIds: string[];
  }>;
} {
  if (!isDraftComplete(draft)) {
    throw new Error("The Match setup draft is incomplete");
  }
  return {
    occurrences: draft.occurrences.map((occurrence) => ({
      occurrenceIndex: occurrence.occurrenceIndex,
      worldId: occurrence.worldId as string,
      selectedScopeIds: [...occurrence.selectedScopeIds],
    })),
  };
}

function replaceOccurrence(
  draft: MatchSetupDraft,
  occurrenceIndex: number,
  change: (occurrence: DraftOccurrence) => DraftOccurrence,
): DraftOccurrence[] {
  return draft.occurrences.map((occurrence) =>
    occurrence.occurrenceIndex === occurrenceIndex
      ? change(occurrence)
      : occurrence,
  );
}

export function matchSetupReducer(
  draft: MatchSetupDraft,
  action: MatchSetupAction,
): MatchSetupDraft {
  switch (action.type) {
    case "choose-world": {
      const current = draft.occurrences.find(
        (occurrence) => occurrence.occurrenceIndex === action.occurrenceIndex,
      );
      // A different World means a different Scope catalogue, so the pool that
      // belonged to the old one is cleared rather than silently carried over.
      // Re-picking the same World keeps the four already chosen.
      const keepScopes = current?.worldId === action.worldId;
      return {
        ...draft,
        issue: undefined,
        occurrences: replaceOccurrence(draft, action.occurrenceIndex, (occurrence) => ({
          ...occurrence,
          worldId: action.worldId,
          selectedScopeIds: keepScopes ? occurrence.selectedScopeIds : [],
        })),
        activeOccurrenceIndex: action.occurrenceIndex,
        activeStep: "scopes",
      };
    }

    case "toggle-scope":
      return {
        ...draft,
        issue: undefined,
        occurrences: replaceOccurrence(draft, action.occurrenceIndex, (occurrence) => {
          if (occurrence.selectedScopeIds.includes(action.scopeId)) {
            return {
              ...occurrence,
              selectedScopeIds: occurrence.selectedScopeIds.filter(
                (id) => id !== action.scopeId,
              ),
            };
          }
          // The fifth pick is refused outright; one must be released first.
          if (occurrence.selectedScopeIds.length >= SCOPES_PER_OCCURRENCE) {
            return occurrence;
          }
          return {
            ...occurrence,
            selectedScopeIds: [...occurrence.selectedScopeIds, action.scopeId],
          };
        }),
      };

    // Both answer a draw that took a moment. A World taken out meanwhile, or
    // already filled, is left as the host has it.
    case "fill-scopes":
    case "drop-world": {
      const waits = (occurrence: DraftOccurrence) =>
        occurrence.worldId === action.worldId &&
        !isOccurrenceComplete(occurrence);
      if (!draft.occurrences.some(waits)) return draft;
      const filled = action.type === "fill-scopes";
      return {
        ...draft,
        ...(filled ? {} : { issue: { message: action.message } }),
        occurrences: draft.occurrences.map((occurrence) =>
          waits(occurrence)
            ? {
                ...occurrence,
                worldId: filled ? occurrence.worldId : null,
                selectedScopeIds: filled ? [...action.scopeIds] : [],
              }
            : occurrence,
        ),
      };
    }

    case "redraw-scopes":
      return {
        ...draft,
        issue: { message: action.message },
        occurrences: replaceOccurrence(draft, action.occurrenceIndex, (occurrence) => ({
          ...occurrence,
          selectedScopeIds: [],
        })),
      };

    case "clear-occurrence":
      return {
        ...draft,
        issue: undefined,
        occurrences: replaceOccurrence(draft, action.occurrenceIndex, (occurrence) => ({
          ...occurrence,
          worldId: null,
          selectedScopeIds: [],
        })),
        activeOccurrenceIndex: action.occurrenceIndex,
        activeStep: "world",
      };

    case "edit-world":
      return {
        ...draft,
        issue: undefined,
        activeOccurrenceIndex: action.occurrenceIndex,
        activeStep: "world",
      };

    case "confirm-scopes": {
      const active = draft.occurrences.find(
        (occurrence) =>
          occurrence.occurrenceIndex === draft.activeOccurrenceIndex,
      );
      if (!active || !isOccurrenceComplete(active)) return draft;
      const next = draft.occurrences.find(
        (occurrence) =>
          occurrence.occurrenceIndex > draft.activeOccurrenceIndex &&
          !isOccurrenceComplete(occurrence),
      );
      // The remaining occurrences come first. Confirming the last one creates
      // the Match and opens the room; there is no step after this one.
      const pending = next ?? firstIncompleteOccurrence(draft);
      return {
        ...draft,
        issue: undefined,
        ...(pending
          ? {
              activeOccurrenceIndex: pending.occurrenceIndex,
              activeStep: "world" as const,
            }
          : {}),
      };
    }

    case "back": {
      if (draft.activeStep === "scopes") {
        return { ...draft, issue: undefined, activeStep: "world" };
      }
      // The World step of a later occurrence goes back to the previous one.
      if (draft.activeOccurrenceIndex === 0) return draft;
      return {
        ...draft,
        issue: undefined,
        activeOccurrenceIndex: draft.activeOccurrenceIndex - 1,
        activeStep: "scopes",
      };
    }

    case "report-issue":
      return {
        ...draft,
        issue: {
          message: action.message,
          ...(action.code ? { code: action.code } : {}),
          ...(action.occurrenceIndex !== undefined
            ? { occurrenceIndex: action.occurrenceIndex }
            : {}),
        },
        // A rejected occurrence is where the host is sent back to, with every
        // other selection intact.
        ...(action.occurrenceIndex !== undefined
          ? {
              activeOccurrenceIndex: action.occurrenceIndex,
              activeStep: "scopes" as const,
            }
          : {}),
      };

    case "clear-issue":
      return { ...draft, issue: undefined };

    case "restore":
      return action.draft;

    case "reset":
      return createDraft();

    default:
      return draft;
  }
}
