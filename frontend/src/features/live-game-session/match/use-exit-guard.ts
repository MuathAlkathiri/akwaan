"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** The history entry this guard owns, so a pop it did not cause is left alone. */
const MARK = "akwaan:match-exit-guard";

/**
 * Keeps the browser's Back button from walking out of a Match.
 *
 * The whole Match lives on one route, so Back is not "the previous stage" — it
 * is the page before the Match, and pressing it takes the shared screen the
 * whole room is watching away mid-game. Nobody means that, and there is no way
 * back into the Match except the link.
 *
 * So Back asks instead of acting. A sentinel entry is pushed on top of the
 * Match's own, and popping it re-pushes it and raises the question; staying
 * costs one tap and loses nothing.
 *
 * Back is never wired to leaving a challenge. «العودة إلى اللوحة» on screen
 * takes both teams off the challenge (it waits on the board, paused), and a
 * misread tap on a phone must not be able to do that to everyone.
 */
export function useExitGuard(active: boolean): {
  asking: boolean;
  stay: () => void;
  leave: () => void;
} {
  const [asking, setAsking] = useState(false);
  // Set while leaving, so the listener does not re-arm the sentinel it is
  // about to step back through.
  const leaving = useRef(false);

  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    leaving.current = false;
    window.history.pushState({ [MARK]: true }, "");

    const onPopState = () => {
      if (leaving.current) return;
      // The sentinel is gone: put it back, so the Match stays on screen while
      // the question is answered, and Back can be pressed again harmlessly.
      window.history.pushState({ [MARK]: true }, "");
      setAsking(true);
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [active]);

  const stay = useCallback(() => setAsking(false), []);

  const leave = useCallback(() => {
    setAsking(false);
    leaving.current = true;
    // Two entries back: the sentinel, then the Match itself.
    window.history.go(-2);
  }, []);

  return { asking, stay, leave };
}
