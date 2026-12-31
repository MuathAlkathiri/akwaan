"use client";

import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AkwaanLoader } from "@/components/akwaan/akwaan-loader";
import { watchOnlyClient } from "@/lib/api/client";
import { InviteCodeContext } from "../components/invite-friends";
import { LiveSessionProvider } from "../components/live-session-provider";
import { useLiveSession } from "../hooks/live-session-context";
import { useHostSoundUnlock } from "../match/components/host-sound";
import { MatchShell } from "../match/components/match-shell";
import { MatchStageRouter } from "../match/match-stage-router";
import type { ViewerClosed } from "../realtime/live-session-socket";
import {
  onAPhone,
  useCopyBoard,
  useCopyBridge,
  useCopyProblem,
} from "./copy-bridge";
import { FarProblemScreen } from "./far-problem";
import { installPageSound } from "./page-sound";
import { useWatchedRoom } from "./use-watched-room";
import type { WatchedRoom } from "./viewer-link-api";

const COPY_ID = "akwaan:far-copy";

/** This tab's own name, so a reload takes its place back and not a second. */
function copyId(): string {
  try {
    const known = window.sessionStorage.getItem(COPY_ID);
    if (known) return known;
    const made = crypto.randomUUID();
    window.sessionStorage.setItem(COPY_ID, made);
    return made;
  } catch {
    return crypto.randomUUID();
  }
}

/**
 * The live copy of the room's TV. The TV's own shell and stages, as the
 * `shared-screen`: it watches, and holds nothing that could act on the Match.
 */
export function FarScreen({ token }: { token: string }) {
  const { room, problem, retry } = useWatchedRoom(token);
  const [closed, setClosed] = useState<ViewerClosed>();
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    const undo = [watchOnlyClient(token), installPageSound()];
    setReady(true);
    return () => undo.forEach((back) => back());
  }, [token]);

  const reason = closed ?? problem;
  useCopyProblem(reason);
  // On a phone the page around the copy says it, where it can be pressed.
  if (reason && onAPhone()) {
    return <div className="min-h-dvh bg-[var(--look-ground)]" />;
  }
  if (reason) {
    return (
      <FarProblemScreen
        problem={reason}
        onAgain={() => {
          setClosed(undefined);
          setAttempt((count) => count + 1);
          retry();
        }}
      />
    );
  }
  if (!room || !ready) return <Waiting />;
  return <Copy key={attempt} token={token} room={room} onClosed={setClosed} />;
}

function Copy({
  token,
  room,
  onClosed,
}: {
  token: string;
  room: WatchedRoom;
  onClosed: (reason: ViewerClosed) => void;
}) {
  // One object for the copy's whole life: a new one would open a new socket.
  const viewer = useMemo(
    () => ({ token, copyId: copyId(), onClosed }),
    [onClosed, token],
  );
  return (
    <LiveSessionProvider sessionId={room.sessionId} viewer={viewer}>
      <InviteCodeContext.Provider value={room.joinCode}>
        <CopyStage />
      </InviteCodeContext.Provider>
    </LiveSessionProvider>
  );
}

/** The TV's shell and stages, inside a session that only watches. */
export function CopyStage() {
  const { snapshot } = useLiveSession();
  useHostSoundUnlock();
  useCopyBridge();
  useCopyBoard(
    snapshot?.match?.stage.key === "challenge" ? snapshot.gameplay : undefined,
  );
  // A screen nobody touches would dim in the middle of a question.
  useScreenAwake();
  return (
    <MatchShell actor="shared-screen">
      {snapshot ? (
        <MatchStageRouter actor="shared-screen" />
      ) : (
        <div className="flex flex-1 items-center justify-center py-8">
          <AkwaanLoader label="نجهّز المباراة..." />
        </div>
      )}
    </MatchShell>
  );
}

function Waiting() {
  return (
    <div className="grid min-h-dvh place-items-center bg-[var(--look-ground)]">
      <AkwaanLoader label="نجهّز المباراة..." />
    </div>
  );
}

function useScreenAwake() {
  useEffect(() => {
    let lock: { release: () => Promise<void> } | undefined;
    let left = false;
    const hold = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock?.request("screen");
        if (left) void next?.release();
        else lock = next;
      } catch {
        // Low battery, or a browser without it: the screen dims as usual.
      }
    };
    void hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      left = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, []);
}
