"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  cancelLiveSession,
  createLiveSession,
  takeOverPreviousPlayers,
} from "@/features/live-game-session/api/live-session-api";
import { trackEvent } from "@/lib/analytics";
import {
  createConfiguredMatch,
  MatchSetupFailure,
  type ConfiguredMatchCreation,
} from "../api/create-configured-match";
import { createUnifiedMatch } from "../api/unified-match.api";
import { matchBoardRoute } from "../routes";
import {
  createDraft,
  isDraftComplete,
  matchSetupReducer,
  type MatchSetupAction,
  type MatchSetupDraft,
} from "./match-setup-draft";
import {
  clearStoredDraft,
  readStoredDraft,
  writeStoredDraft,
} from "./match-setup-storage";

export type MatchLaunchResult =
  | { ok: true; created: ConfiguredMatchCreation }
  | { ok: false; failure: MatchSetupFailure };

const DEFAULT_DEPENDENCIES = {
  createSession: createLiveSession,
  createMatch: createUnifiedMatch,
  cancelSession: cancelLiveSession,
  takeOverPlayers: takeOverPreviousPlayers,
};

/**
 * The setup wizard's state.
 *
 * Everything is local until the host confirms: the reducer owns the draft, the
 * storage module survives a refresh, and exactly one function talks to the server.
 * A second submission is refused while the first is in flight, so a double click
 * cannot produce two sessions.
 */
export function useMatchSetup(
  initialWorldId?: string,
  dependencies: Partial<typeof DEFAULT_DEPENDENCIES> = {},
) {
  const router = useRouter();
  const [draft, dispatch] = useReducer(matchSetupReducer, undefined, createDraft);
  const [submitting, setSubmitting] = useState(false);
  const [rolledBack, setRolledBack] = useState(false);
  const [restored, setRestored] = useState(false);
  // Ref, not state: a second click must be refused in the same tick, before any
  // re-render could have told the button it is disabled.
  const inFlight = useRef(false);

  useEffect(() => {
    const stored = readStoredDraft();
    if (stored) dispatch({ type: "restore", draft: stored });
    if (initialWorldId) {
      dispatch({
        type: "choose-world",
        occurrenceIndex: 0,
        worldId: initialWorldId,
      });
    }
    setRestored(true);
  }, [initialWorldId]);

  useEffect(() => {
    // Only persist once the initial read has happened, so an empty first render
    // cannot overwrite a recoverable draft.
    if (restored) writeStoredDraft(draft);
  }, [draft, restored]);

  const act = useCallback(
    (action: MatchSetupAction) => dispatch(action),
    [],
  );

  /**
   * Creates a Match from a complete plan and opens its room. Answers
   * `undefined` when there was nothing to do: another creation is in flight, or
   * the plan is incomplete. The draft on screen is not involved, so a plan
   * drawn for the host never replaces the one they were building.
   */
  const launch = useCallback(async (
    plan: MatchSetupDraft,
  ): Promise<MatchLaunchResult | undefined> => {
    if (inFlight.current || !isDraftComplete(plan)) return undefined;
    inFlight.current = true;
    setSubmitting(true);
    setRolledBack(false);
    dispatch({ type: "clear-issue" });
    try {
      const resolved = { ...DEFAULT_DEPENDENCIES, ...dependencies };
      const created = await createConfiguredMatch(plan, resolved);
      // The phones still sitting in the host's previous game move into this
      // one by themselves, so a room playing again does not scan again. Best
      // effort and not awaited: the Match exists either way, and the QR in the
      // waiting room still works for anyone this misses.
      void resolved
        .takeOverPlayers(created.sessionId)
        .catch(() => undefined);
      // The reconnect credential is the only thing worth keeping, and only for
      // this tab: it is how the host resumes the Match it just created.
      try {
        window.sessionStorage.setItem(
          `live-session-reconnect:${created.sessionId}`,
          created.reconnectToken,
        );
      } catch {
        // A storage-denied browser still has a real Match to play.
      }
      // Cleared only now that a Match actually exists.
      clearStoredDraft();
      trackEvent("match_created", { kind: "new" });
      router.push(matchBoardRoute(created.sessionId));
      return { ok: true, created };
    } catch (cause) {
      const failure =
        cause instanceof MatchSetupFailure
          ? cause
          : new MatchSetupFailure(
              {
                code: "UNKNOWN_ERROR",
                message: "ما ضبط إنشاء المباراة. جرّب مرة ثانية.",
                retryable: true,
              },
              false,
            );
      setRolledBack(failure.sessionRolledBack);
      return { ok: false, failure };
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }, [dependencies, router]);

  /** Launches the draft on screen; a refusal is shown against it. */
  const start = useCallback(async () => {
    const result = await launch(draft);
    if (!result) return undefined;
    if (result.ok) return result.created;
    const { detail } = result.failure;
    dispatch({
      type: "report-issue",
      message: detail.message,
      code: detail.code,
      ...(detail.occurrenceIndex !== undefined
        ? { occurrenceIndex: detail.occurrenceIndex }
        : {}),
    });
    return undefined;
  }, [draft, launch]);

  return { draft, act, start, launch, submitting, rolledBack, restored };
}

export type MatchSetupController = ReturnType<typeof useMatchSetup>;
export type { MatchSetupDraft };
