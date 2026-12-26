import { useCallback, useEffect, useRef, useState } from "react";

import { acceptCandidate, isStaleDecision, rejectWithReason } from "./publish-candidate";
import { NOT_SAVED } from "./refusal-texts";
import type { OwnerRejectReason } from "./reject-reasons";
import type { ReviewCandidate } from "./types";

/** How long the latest decision waits, so «تراجع» can still take it back. */
export const UNDO_MS = 5_000;

/** A tap this soon after a question appears was meant for the one before it. */
export const SAME_TAP_MS = 500;

export type InboxDecision =
  | { kind: "accept"; candidate: ReviewCandidate; favourite?: boolean }
  | { kind: "reject"; candidate: ReviewCandidate; reason: OwnerRejectReason; note?: string };

/**
 * The owner decides faster than the server saves. The latest decision is held
 * for five seconds; every earlier one is sent, one after another, behind the
 * screen. The held decision and the line live in refs, so leaving the page
 * sends what is really held and not what an old render saw.
 *
 * A tab closed hard may drop the request. The question then still waits on the
 * server and comes back in the inbox.
 */
export function useInboxDecisions(handlers: {
  onSaved: (candidateId: string) => void;
  /** Not saved: the question goes to the end of the inbox with this reason, in the owner's words. */
  onFailed: (candidate: ReviewCandidate, reason: string) => void;
}) {
  const [held, setHeld] = useState<InboxDecision | null>(null);
  const [saving, setSaving] = useState(0);
  const heldRef = useRef<InboxDecision | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const line = useRef<Promise<void>>(Promise.resolve());
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  const send = useCallback((decision: InboxDecision) => {
    const { candidate } = decision;
    setSaving((count) => count + 1);
    line.current = line.current.then(async () => {
      let refusal: string | null = null;
      try {
        refusal =
          decision.kind === "accept"
            ? await acceptCandidate(candidate, decision.favourite)
            : await rejectWithReason(candidate, decision.reason, decision.note);
      } catch (error) {
        refusal = isStaleDecision(error) ? null : NOT_SAVED;
      }
      setSaving((count) => count - 1);
      if (refusal === null) latest.current.onSaved(candidate.candidateId);
      else latest.current.onFailed(candidate, refusal);
    });
  }, []);

  /** Takes the held decision out, whatever happens to it next. */
  const release = useCallback(() => {
    clearTimeout(timer.current);
    const decision = heldRef.current;
    heldRef.current = null;
    setHeld(null);
    return decision;
  }, []);

  const flush = useCallback(() => {
    const decision = release();
    if (decision) send(decision);
  }, [release, send]);

  const decide = useCallback(
    (decision: InboxDecision) => {
      flush();
      heldRef.current = decision;
      setHeld(decision);
      timer.current = setTimeout(flush, UNDO_MS);
    },
    [flush],
  );

  const undo = useCallback(() => release()?.candidate ?? null, [release]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      flush();
    };
  }, [flush]);

  return { decide, undo, held, saving };
}
