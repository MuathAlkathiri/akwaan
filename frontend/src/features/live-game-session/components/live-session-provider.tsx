"use client";

import type { ChatChannel, ChatListener } from "../chat/chat-channel";
import type {
  FarCallState,
  VoiceChannel,
  VoiceNotice,
  VoiceReply,
} from "../voice/voice-channel";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { authStorage } from "@/features/auth/storage/auth-storage";
import { teamColorVariables } from "@/lib/team-palette";
import {
  acknowledgePresentationReady,
  chooseOwnLiveTeam,
  getLiveSession,
  recordContentSignal,
  setMatchDouble,
} from "../api/live-session-api";
import {
  pickNextChallenge,
  startPickedChallenge,
} from "@/features/match-setup/api/unified-match.api";
import { sendMiniMatch } from "@/features/mini-match/mini-match.api";
import {
  LiveSessionContext,
  type GameplayCommandDelivery,
  type GameplayCommandOptions,
  type LiveSessionCommandOptions,
} from "../hooks/live-session-context";
import { LiveSessionClockContext } from "../hooks/live-session-clock-context";
import type { DrawingChannel } from "../eraser/eraser-client";
import {
  LiveSessionSocket,
  type ViewerClosed,
} from "../realtime/live-session-socket";
import { liveSessionReducer } from "../state/live-session-reducer";

export function LiveSessionProvider({
  sessionId,
  children,
  participantCredential,
  initialSnapshot,
  viewer,
}: {
  sessionId: string;
  children: ReactNode;
  participantCredential?: string;
  initialSnapshot?: import("../model").LiveSessionSnapshot;
  /** A copy of the TV. It keeps one object for its whole life. */
  viewer?: {
    token: string;
    copyId: string;
    onClosed: (reason: ViewerClosed) => void;
  };
}) {
  const watchOnly = Boolean(viewer);
  const initial = useQuery({
    queryKey: ["live-game-session", sessionId],
    queryFn: () => getLiveSession(sessionId),
    enabled: Boolean(sessionId) && !participantCredential && !watchOnly,
    initialData: initialSnapshot,
    staleTime: 0,
  });
  const [state, dispatch] = useReducer(liveSessionReducer, {
    connection: "connecting",
  });
  const [nowMs, setNowMs] = useState(() => Date.now());
  // Monotonic per-connection counter, bumped every time the socket (re)connects.
  // A recurring fair-start acknowledgement is bound to the connection epoch so a
  // reconnect — after which the server has withdrawn the old connection's
  // readiness — forces a fresh acknowledgement, while an ordinary runtime revision
  // bump on the same live connection does not.
  const [connectionEpoch, setConnectionEpoch] = useState(0);
  const [syncState, setSyncState] = useState<
    "idle" | "resynchronizing" | "restored"
  >("idle");
  const socketRef = useRef<LiveSessionSocket>();
  const drawingListeners = useRef(
    new Set<(event: string, args: unknown[]) => void>(),
  );
  const chatListeners = useRef(new Set<ChatListener>());
  const voiceListeners = useRef(new Set<(notice: VoiceNotice) => void>());
  const farCallListeners = useRef(new Set<(call: FarCallState) => void>());
  const snapshotRef = useRef(state.snapshot);
  const syncStateRef = useRef(syncState);
  const restoredTimerRef = useRef<number>();

  useEffect(() => {
    snapshotRef.current = state.snapshot;
  }, [state.snapshot]);

  useEffect(() => {
    syncStateRef.current = syncState;
  }, [syncState]);

  const adoptSnapshot = useCallback(
    (snapshot: import("../model").LiveSessionSnapshot) => {
      dispatch({ type: "snapshot", snapshot, receivedAtMs: Date.now() });
    },
    [],
  );

  useEffect(() => {
    if (initial.data) {
      dispatch({
        type: "snapshot",
        snapshot: initial.data,
        receivedAtMs: Date.now(),
      });
    }
  }, [initial.data]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const token =
      viewer?.token ?? participantCredential ?? authStorage.getToken();
    if (!token) {
      dispatch({
        type: "error",
        error: { code: "UNAUTHORIZED", message: "Authentication is required" },
      });
      return;
    }
    const socket = new LiveSessionSocket();
    socketRef.current = socket;
    socket.connect({
      sessionId,
      token,
      onSnapshot: (snapshot) => {
        adoptSnapshot(snapshot);
        if (syncStateRef.current === "resynchronizing") {
          window.clearTimeout(restoredTimerRef.current);
          // The first socket snapshot is initial hydration, not a recovery.
          // Only an already-rendered Match can genuinely return from a resync.
          if (snapshotRef.current) {
            setSyncState("restored");
            restoredTimerRef.current = window.setTimeout(
              () => setSyncState("idle"),
              1800,
            );
          } else {
            setSyncState("idle");
          }
        }
      },
      onConnection: (connection) => {
        dispatch({ type: "connection", connection });
        // A fresh live connection (initial connect or a reconnect) starts a new
        // epoch; the server treats it as a new socket that must acknowledge again.
        if (connection === "connected")
          setConnectionEpoch((epoch) => epoch + 1);
      },
      onError: (error) => dispatch({ type: "error", error }),
      onResyncing: () =>
        setSyncState(snapshotRef.current ? "resynchronizing" : "idle"),
      shouldRecoverMatch: (event) => {
        const match = snapshotRef.current?.match;
        if (match && event.matchId !== match.id) return false;
        return !match || event.matchRevision > match.revision;
      },
      participant: Boolean(participantCredential),
      ...(viewer
        ? { viewer: { copyId: viewer.copyId, onClosed: viewer.onClosed } }
        : {}),
      onDrawing: (event, args) =>
        drawingListeners.current.forEach((listener) => listener(event, args)),
      onChat: (event, payload) =>
        chatListeners.current.forEach((listener) => listener(event, payload)),
      onVoice: (notice) =>
        voiceListeners.current.forEach((listener) => listener(notice)),
      onVoiceRoom: (call) =>
        farCallListeners.current.forEach((listener) => listener(call)),
    });
    return () => {
      window.clearTimeout(restoredTimerRef.current);
      socket.disconnect();
      socketRef.current = undefined;
    };
  }, [adoptSnapshot, participantCredential, sessionId, viewer]);

  useEffect(() => {
    // A phone that slept, or changed network, can come back holding a
    // connection that still reads "connected" but carries nothing — and a
    // snapshot request on it is simply lost. So each return also checks the
    // connection, and a dead one is replaced (which refetches state itself).
    const wake = () => {
      socketRef.current?.requestSnapshot();
      socketRef.current?.checkConnection();
    };
    const restore = () => {
      if (document.visibilityState === "visible") wake();
    };
    document.addEventListener("visibilitychange", restore);
    // iOS Safari also restores a page from its back/forward cache without ever
    // hiding it, and a phone that was frozen mid-match comes back holding
    // whatever it had. `pageshow` is the event that fires for that, and it goes
    // through the same canonical request as everything else.
    window.addEventListener("pageshow", wake);
    // Wi-Fi to mobile data, or signal back: the old connection rarely survives.
    window.addEventListener("online", wake);
    return () => {
      document.removeEventListener("visibilitychange", restore);
      window.removeEventListener("pageshow", wake);
      window.removeEventListener("online", wake);
    };
  }, []);

  const resync = useCallback(() => socketRef.current?.requestSnapshot(), []);

  const updateMatchDouble = useCallback(
    async (armed: boolean, assignmentSequence: number) => {
      const match = snapshotRef.current?.match;
      if (!participantCredential || !match) return;
      const next = await setMatchDouble(sessionId, participantCredential, {
        commandId: crypto.randomUUID(),
        expectedMatchRevision: match.revision,
        assignmentSequence,
        armed,
      });
      adoptSnapshot(next);
    },
    [adoptSnapshot, participantCredential, sessionId],
  );

  // Phone only: both sign with the player's credential, and both send the
  // Match revision they were decided on.
  const pickChallenge = useMemo(
    () =>
      participantCredential
        ? async (input: {
            commandId: string;
            occurrenceIndex: number;
            slotKey: string;
          }) => {
            const match = snapshotRef.current?.match;
            if (!match) return;
            adoptSnapshot(
              await pickNextChallenge(sessionId, participantCredential, {
                ...input,
                expectedMatchRevision: match.revision,
              }),
            );
          }
        : undefined,
    [adoptSnapshot, participantCredential, sessionId],
  );
  const startChallenge = useMemo(
    () =>
      participantCredential
        ? async (input: { commandId: string }) => {
            const match = snapshotRef.current?.match;
            if (!match) return;
            adoptSnapshot(
              await startPickedChallenge(sessionId, participantCredential, {
                ...input,
                expectedMatchRevision: match.revision,
              }),
            );
          }
        : undefined,
    [adoptSnapshot, participantCredential, sessionId],
  );

  /**
   * Undefined without a credential, deliberately.
   *
   * It used to be a function that returned silently when the credential was
   * missing, so the control still rendered, still showed the tap as taken, and
   * sent nothing — the player was told their opinion counted when it did not.
   * Leaving it undefined lets the control's own guard hide it, which is the
   * honest answer: no way to sign the signal, no control.
   */
  const switchOwnTeam = useMemo(
    () =>
      participantCredential
        ? async (participantId: string, teamId: string) => {
            const current = snapshotRef.current;
            if (!current) return;
            adoptSnapshot(
              await chooseOwnLiveTeam(participantCredential, participantId, {
                teamId,
                expectedRevision: current.revision,
                commandId: crypto.randomUUID(),
              }),
            );
          }
        : undefined,
    [adoptSnapshot, participantCredential],
  );

  const miniMatch = useMemo(() => {
    if (!participantCredential) return undefined;
    const send = async (
      action: Parameters<typeof sendMiniMatch>[2],
      body?: Record<string, unknown>,
    ) =>
      adoptSnapshot(
        await sendMiniMatch(sessionId, participantCredential, action, body),
      );
    return {
      begin: () => send("begin"),
      changeScopes: (input: {
        commandId: string;
        selectedScopeIds: string[];
      }) =>
        send("scopes", {
          ...input,
          expectedMatchRevision: snapshotRef.current?.match?.revision,
        }),
      finish: () => send("continue"),
      end: () => send("end"),
    };
  }, [adoptSnapshot, participantCredential, sessionId]);

  const sendContentSignal = useMemo(
    () =>
      participantCredential
        ? async (contentItemId: string, kind: "liked" | "defect") => {
            await recordContentSignal(participantCredential, {
              contentItemId,
              kind,
            });
          }
        : undefined,
    [participantCredential],
  );

  const command = useCallback(
    (action: string, options: LiveSessionCommandOptions = {}) => {
      if (!state.snapshot || watchOnly) return;
      socketRef.current?.command(`live-session:${action}`, {
        sessionId,
        expectedRevision: state.snapshot.revision,
        commandId: crypto.randomUUID(),
        clientTimestamp: new Date().toISOString(),
        ...options,
      });
    },
    [sessionId, state.snapshot, watchOnly],
  );

  const bombProbe = useCallback(
    (input: {
      roundId: string;
      itemIndex: number;
      heard: string;
      clientJson?: string;
    }) => socketRef.current?.probeBombAnswer({ sessionId, ...input }),
    [sessionId],
  );

  const drawing = useMemo<DrawingChannel>(
    () => ({
      send: (event, ...args) =>
        watchOnly && event !== "draw:join"
          ? false
          : (socketRef.current?.sendDrawing(event, ...args) ?? false),
      listen: (listener) => {
        const listeners = drawingListeners.current;
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    }),
    [watchOnly],
  );

  const chat = useMemo<ChatChannel | undefined>(
    () =>
      participantCredential
        ? {
            join: () => socketRef.current?.joinChat(sessionId),
            send: async (message) =>
              (await socketRef.current?.sendChat(message)) ?? {
                ok: false,
                code: "NO_ANSWER",
              },
            listen: (listener) => {
              const listeners = chatListeners.current;
              listeners.add(listener);
              return () => listeners.delete(listener);
            },
          }
        : undefined,
    [participantCredential, sessionId],
  );

  const voice = useMemo<VoiceChannel | undefined>(() => {
    if (!participantCredential) return undefined;
    const ask = async <T,>(
      event: string,
      payload?: object,
    ): Promise<VoiceReply<T>> =>
      (await socketRef.current?.askVoice<T>(event, payload)) ?? {
        ok: false,
        code: "NO_ANSWER",
      };
    return {
      join: (how) => ask("voice:join", { sessionId, ...how }),
      publish: (own) => ask("voice:publish", own),
      hear: () => ask("voice:hear"),
      answer: (sdp) => ask("voice:answer", { sdp }),
      leave: () => socketRef.current?.leaveVoice(),
      room: (token) =>
        ask("voice:room", { sessionId, ...(token ? { token } : {}) }),
      listenRoom: (listener) => {
        const listeners = farCallListeners.current;
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      listen: (listener) => {
        const listeners = voiceListeners.current;
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
  }, [participantCredential, sessionId]);

  const ryoChoice = useCallback(
    async (input: {
      itemIndex: number;
      optionId?: string;
      decision?: string;
    }) =>
      socketRef.current?.saveRyoChoice({ sessionId, ...input }) ?? {
        ok: false as const,
        code: "NO_ANSWER",
      },
    [sessionId],
  );

  const gameplayCommand = useCallback(
    (
      action: string,
      options: GameplayCommandOptions = {},
      delivery?: GameplayCommandDelivery,
    ) => {
      if (watchOnly) return;
      if (!state.snapshot?.gameplay || !socketRef.current) {
        // A caller following its command must hear that it never left;
        // everyone else keeps the old silent no-op.
        if (delivery)
          throw new Error("Live session connection is not available");
        return;
      }
      socketRef.current.command(
        `live-session:${action}`,
        {
          sessionId,
          expectedSessionRevision: state.snapshot.revision,
          expectedRuntimeRevision: state.snapshot.gameplay.revision,
          expectedInteractionRevision:
            state.snapshot.gameplay.activeRound?.interaction?.revision,
          commandId: crypto.randomUUID(),
          clientTimestamp: new Date().toISOString(),
          ...options,
        },
        // Decided against the snapshot the socket has just adopted. The ref
        // only catches up after React renders, so reading it here could rebuild
        // a retry from the very revisions the server just called stale.
        (adopted) => {
          const latest = adopted ?? snapshotRef.current;
          if (!latest?.gameplay) return undefined;
          if (delivery?.canResend && !delivery.canResend(latest)) {
            return undefined;
          }
          return {
            expectedSessionRevision: latest.revision,
            expectedRuntimeRevision: latest.gameplay.revision,
            expectedInteractionRevision:
              latest.gameplay.activeRound?.interaction?.revision,
          };
        },
        delivery?.onOutcome,
      );
    },
    [sessionId, state.snapshot, watchOnly],
  );

  // Fair-start: tell the server this surface has adopted the runtime and can
  // present it. The revisions come from the caller (the renderer, reading the
  // exact awaiting snapshot on screen), NOT from `snapshotRef` — a cold-open or
  // refresh into an already-awaiting runtime used to race the ref and drop the
  // acknowledgement silently. The promise resolves once the server accepted it
  // (and the adopted snapshot reflects the activation immediately) and rejects
  // otherwise, so the caller pins only a real success and retries a real failure.
  // Activation is idempotent server-side, so a duplicate is harmless.
  const presentationReady = useCallback(
    (input: {
      expectedSessionRevision: number;
      expectedRuntimeRevision: number;
      presentationGeneration?: number;
    }) =>
      acknowledgePresentationReady(sessionId, {
        commandId: crypto.randomUUID(),
        expectedSessionRevision: input.expectedSessionRevision,
        expectedRuntimeRevision: input.expectedRuntimeRevision,
        ...(input.presentationGeneration !== undefined
          ? { presentationGeneration: input.presentationGeneration }
          : {}),
      }).then((next) => {
        adoptSnapshot(next);
      }),
    [sessionId, adoptSnapshot],
  );

  /**
   * Fair-start acknowledgement for the multi-surface contract (RYO). Unlike the
   * HTTP path, this goes through the socket so the server can bind the ack to
   * the exact connection (`client.id`) and withdraw it on disconnect. The server
   * derives the surface capability from the actor identity; the client never
   * claims a role. It resolves only when the server took the acknowledgement, so
   * the surface says it once; it rejects when it was refused, unanswered, or
   * there is no live connection, and the next snapshot may try again.
   */
  const presentationReadySocket = useCallback(
    (input: {
      expectedSessionRevision: number;
      expectedRuntimeRevision: number;
      presentationGeneration?: number;
      presentationOutcome?:
        "ready" | "media-unavailable" | "autoplay-blocked" | "retry";
    }) => {
      const socket = socketRef.current;
      if (!socket)
        return Promise.reject(new Error("No live session connection"));
      return socket.presentationReady(
        {
          sessionId,
          commandId: crypto.randomUUID(),
          expectedSessionRevision: input.expectedSessionRevision,
          expectedRuntimeRevision: input.expectedRuntimeRevision,
          ...(input.presentationGeneration !== undefined
            ? { presentationGeneration: input.presentationGeneration }
            : {}),
          // Omitted when `ready`, so an unchanged client still sends exactly
          // the payload it always did.
          ...(input.presentationOutcome &&
          input.presentationOutcome !== "ready"
            ? { presentationOutcome: input.presentationOutcome }
            : {}),
        },
        () => {
          const latest = snapshotRef.current;
          if (!latest?.gameplay) return undefined;
          return {
            expectedSessionRevision: latest.revision,
            expectedRuntimeRevision: latest.gameplay.revision,
            ...(input.presentationGeneration !== undefined
              ? { presentationGeneration: input.presentationGeneration }
              : {}),
          };
        },
      );
    },
    [sessionId],
  );

  // Deliberately without `nowMs`. The clock ticks four times a second, and
  // while it was part of this object every tick handed all ~29 consumers a new
  // value and rerendered them for a change none of them had asked about. It is
  // published on its own context below, so a tick now reaches only the
  // components that draw time.
  const value = useMemo(
    () => ({
      snapshot: state.snapshot,
      connection: state.connection,
      error:
        state.error ??
        (initial.error
          ? { code: "LOAD_FAILED", message: "Unable to load live session" }
          : undefined),
      snapshotReceivedAtMs: state.snapshotReceivedAtMs,
      syncState,
      connectionEpoch,
      command,
      gameplayCommand,
      drawing,
      chat,
      voice,
      // A copy says nothing of what it can show: nobody waits for it.
      ...(watchOnly
        ? { watchOnly }
        : { bombProbe, ryoChoice, presentationReady, presentationReadySocket }),
      recordContentSignal: sendContentSignal,
      adoptSnapshot,
      resync,
      setMatchDouble: updateMatchDouble,
      pickNextChallenge: pickChallenge,
      startPickedChallenge: startChallenge,
      chooseOwnTeam: switchOwnTeam,
      miniMatch,
    }),
    [
      command,
      gameplayCommand,
      bombProbe,
      ryoChoice,
      drawing,
      chat,
      voice,
      presentationReady,
      presentationReadySocket,
      adoptSnapshot,
      initial.error,
      state.connection,
      state.error,
      state.snapshot,
      state.snapshotReceivedAtMs,
      syncState,
      connectionEpoch,
      resync,
      updateMatchDouble,
      sendContentSignal,
      pickChallenge,
      startChallenge,
      switchOwnTeam,
      miniMatch,
      watchOnly,
    ],
  );

  // Memoised for the same reason: this provider still rerenders on every tick
  // because it owns the clock, and an unmemoised style object would hand the
  // wrapper below a new prop each time and undo the isolation.
  const teamColors = useMemo(
    () => teamColorVariables(state.snapshot?.teams ?? []),
    [state.snapshot?.teams],
  );

  return (
    <LiveSessionContext.Provider value={value}>
      <LiveSessionClockContext.Provider value={nowMs}>
        {/**
         * The teams' colours, applied once for every screen inside a session.
         *
         * Both clients read the same two ids off the same snapshot, so the shared
         * screen and every phone resolve `--team-{n}-*` to the same hues without
         * exchanging anything. Placing this here rather than in each surface is what
         * stops one screen from picking its own colours again.
         */}
        <div data-testid="team-colour-scope" style={teamColors}>
          {children}
        </div>
      </LiveSessionClockContext.Provider>
    </LiveSessionContext.Provider>
  );
}
