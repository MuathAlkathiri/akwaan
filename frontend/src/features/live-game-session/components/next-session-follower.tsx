"use client";

import { useEffect, useRef } from "react";
import { followNextLiveSession } from "../api/live-session-api";
import { useLiveSession } from "../hooks/live-session-context";
import type { ParticipantCredential } from "../model";

/**
 * Moves this phone into the game the host opened next.
 *
 * Renders nothing. When the room's snapshot names a next game, the phone asks
 * to be seated there under the same name, character and side, and hands the new
 * credential up so the page swaps to the new game in place: same tab, same URL,
 * no QR. One attempt per next game; if it fails (the new game already started,
 * the name is in use) the phone stays where it is and the new game's QR still
 * works.
 */
export function NextSessionFollower({
  credential,
  onFollowed,
  follow = followNextLiveSession,
}: {
  credential: string;
  onFollowed: (next: ParticipantCredential) => void;
  follow?: typeof followNextLiveSession;
}) {
  const { snapshot } = useLiveSession();
  const nextSessionId = snapshot?.nextSessionId;
  const attempted = useRef<string>();

  useEffect(() => {
    if (!nextSessionId || attempted.current === nextSessionId) return;
    attempted.current = nextSessionId;
    // Not cancelled on re-render: the attempt is made once, so its answer must
    // land even if the effect re-runs before it arrives.
    follow(credential)
      .then(onFollowed)
      .catch(() => undefined);
  }, [credential, follow, nextSessionId, onFollowed]);

  return null;
}
