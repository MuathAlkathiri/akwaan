"use client";

import { createContext, useContext } from "react";
import type {
  LiveSessionConnectionState,
  LiveSessionError,
  LiveSessionSnapshot,
} from "../model";
import type { CommandOutcome } from "../realtime/live-session-socket";
import type { ChatChannel } from "../chat/chat-channel";
import type { VoiceChannel } from "../voice/voice-channel";
import type { DrawingChannel } from "../eraser/eraser-client";

export interface LiveSessionCommandOptions {
  teamId?: string;
  reason?: string;
  winnerTeamId?: string;
}

export interface GameplayCommandOptions {
  roundId?: string;
  activeTeamId?: string;
  activeParticipantId?: string;
  reason?: string;
  commandType?: string;
  payload?: Record<string, string | number | boolean | null>;
  submissionId?: string;
  accepted?: boolean;
  reasonCode?: string;
  /**
   * The press this send belongs to. A caller that sends one press again gives
   * the same id, so the server applies it once; without one each send is new.
   */
  commandId?: string;
}

/**
 * How a caller follows one gameplay command through to the server's answer.
 * Kept apart from `GameplayCommandOptions`, which is the wire payload.
 */
export interface GameplayCommandDelivery {
  /** Told once what became of the command. Arms the acknowledgement timeout. */
  onOutcome: (outcome: CommandOutcome) => void;
  /**
   * Consulted against the newest snapshot before any automatic resend. False
   * means the command no longer applies — a new question, a passed turn, a
   * finished round — and it is not sent again.
   */
  canResend?: (latest: LiveSessionSnapshot) => boolean;
}

export interface MiniMatchCommands {
  /** The first player starts the game. */
  begin: () => Promise<void>;
  /** The first player changes the World's four Scopes. */
  changeScopes: (input: {
    commandId: string;
    selectedScopeIds: string[];
  }) => Promise<void>;
  /** From the last challenge's result to the end. */
  finish: () => Promise<void>;
  /** Ends the game when the other player has been gone two minutes. */
  end: () => Promise<void>;
}

export interface LiveSessionContextValue {
  /**
   * A copy of the TV for a friend who is far away. Everything that would act on
   * the Match is absent or does nothing, and the server refuses it anyway.
   */
  watchOnly?: boolean;
  snapshot?: LiveSessionSnapshot;
  connection: LiveSessionConnectionState;
  error?: LiveSessionError;
  /**
   * When the current snapshot was adopted, for aligning server timestamps with
   * the client clock. Changes once per snapshot, not on every tick — the tick
   * itself lives in `useLiveSessionClock`.
   */
  snapshotReceivedAtMs?: number;
  syncState?: "idle" | "resynchronizing" | "restored";
  /**
   * Monotonic counter bumped on every socket (re)connect. A recurring fair-start
   * acknowledgement binds to this so a reconnect — after which the server has
   * withdrawn the old connection's readiness — forces a fresh acknowledgement,
   * while an ordinary runtime revision bump on the same connection does not.
   */
  connectionEpoch?: number;
  command: (action: string, options?: LiveSessionCommandOptions) => void;
  gameplayCommand: (
    action: string,
    options?: GameplayCommandOptions,
    delivery?: GameplayCommandDelivery,
  ) => void;
  /**
   * القنبلة only: ask the server whether a reading still being spoken holds
   * the answer. A miss changes nothing anywhere, and a hit arrives as the
   * snapshot of the answer it became; the verdict matters only to a spoken skip.
   */
  bombProbe?: (input: {
    roundId: string;
    itemIndex: number;
    heard: string;
    clientJson?: string;
  }) => Promise<boolean> | void;
  /**
   * «اقرأ خصمك» only: keep a pick on the server without any other device being
   * told that anything happened.
   */
  ryoChoice?: (input: {
    itemIndex: number;
    optionId?: string;
    decision?: string;
  }) => Promise<{ ok: true } | { ok: false; code: string }>;
  /** «رسمسح» only: the live drawing, which no snapshot carries. */
  drawing?: DrawingChannel;
  /** A player's own phone only: the room's chat, which no snapshot carries. */
  chat?: ChatChannel;
  /** The same: the greetings of the room's call. */
  voice?: VoiceChannel;
  /**
   * Fair-start: acknowledge this surface can present the runtime at exactly these
   * revisions. The caller supplies the revisions from the snapshot it is looking
   * at, so delivery does not depend on any provider-internal ref catching up.
   * Resolves when the server accepts the acknowledgement and rejects on failure,
   * so the caller can pin a real success and retry a genuine failure. The server
   * activates once and is idempotent, so a duplicate acknowledgement is harmless.
   */
  presentationReady?: (input: {
    expectedSessionRevision: number;
    expectedRuntimeRevision: number;
    presentationGeneration?: number;
  }) => Promise<void>;
  /**
   * Fair-start acknowledgement over the socket for the multi-surface contract
   * (RYO). The server derives the surface capability from the actor identity and
   * binds the ack to the exact connection (`client.id`), so a disconnect withdraws
   * it and the surface must acknowledge again. Rejects if there is no live socket.
   */
  presentationReadySocket?: (input: {
    expectedSessionRevision: number;
    expectedRuntimeRevision: number;
    presentationGeneration?: number;
    /**
     * What this surface is saying. `ready` (the default) is "I can present";
     * the failure reasons are "I cannot", which leaves the barrier up so the
     * gameplay clock never starts; `retry` is the host reopening it.
     */
    presentationOutcome?:
      | "ready"
      | "media-unavailable"
      | "autoplay-blocked"
      | "retry";
  }) => Promise<void>;
  /**
   * A player's verdict on the question on screen, from their own phone.
   *
   * Absent on the shared screen, which has no participant credential and is
   * not where anyone is sitting with a phone in their hand.
   */
  recordContentSignal?: (
    contentItemId: string,
    kind: "liked" | "defect",
  ) => Promise<void>;
  adoptSnapshot?: (snapshot: LiveSessionSnapshot) => void;
  resync?: () => void;
  setMatchDouble?: (
    armed: boolean,
    assignmentSequence: number,
  ) => Promise<void>;
  /**
   * The picker's phone chooses the next challenge. Present only on a phone
   * (it signs with the player's credential). `commandId` is fixed per tap, so a
   * retry is a replay.
   */
  pickNextChallenge?: (input: {
    commandId: string;
    occurrenceIndex: number;
    slotKey: string;
  }) => Promise<void>;
  /** The picker's phone starts the prepared challenge. Phone only. */
  startPickedChallenge?: (input: { commandId: string }) => Promise<void>;
  /** «بدّل فريقك»: this phone's player moves to `teamId`. Phone only. */
  chooseOwnTeam?: (participantId: string, teamId: string) => Promise<void>;
  /**
   * A Match on phones only: what its players ask for in place of a host. Phone
   * only; the server refuses it in every other room.
   */
  miniMatch?: MiniMatchCommands;
}

export const LiveSessionContext = createContext<LiveSessionContextValue | null>(
  null,
);

export function useLiveSession(): LiveSessionContextValue {
  const context = useContext(LiveSessionContext);
  if (!context) {
    throw new Error("useLiveSession must be used within LiveSessionProvider");
  }
  return context;
}

export function useLiveSessionConnection() {
  const { connection, error } = useLiveSession();
  return { connection, error };
}

export function useLiveSessionCommands() {
  return useLiveSession().command;
}

export function useActiveTurn() {
  const { snapshot } = useLiveSession();
  if (!snapshot?.activeTeamId) return undefined;
  return snapshot.teams.find((team) => team.id === snapshot.activeTeamId);
}
