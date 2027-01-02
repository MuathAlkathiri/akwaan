import type { LiveSessionMatchSnapshot } from "./match/types";

export type LiveSessionStatus =
  | "waiting"
  | "ready"
  | "active"
  | "paused"
  | "finished"
  | "cancelled"
  | "expired";

export interface LiveSessionClockSnapshot {
  allocatedMs: number;
  consumedMs: number;
  remainingMs: number;
  startedAt?: string;
  running: boolean;
  expired: boolean;
}

export interface LiveSessionSnapshot {
  sessionId: string;
  parentGameId?: string;
  parentGameQuestionId?: string;
  mode: { key: string; version: number };
  /** `phones`: a Match with no shared screen. Absent on every other one. */
  screens?: "tv" | "phones";
  /** On `phones` only: the player who opened the room, and starts the game. */
  hostParticipantId?: string;
  status: LiveSessionStatus;
  revision: number;
  serverTimestamp: string;
  activeTeamId?: string;
  round: { number: number };
  currentTurn?: {
    sequence: number;
    teamId: string;
    startedAt: string;
    endedAt?: string;
    transitionReason: string;
  };
  teams: Array<{
    id: string;
    name: string;
    active: boolean;
    /**
     * The colour the host chose for this team, as a palette id. Absent on sessions
     * created before the pick existed, or derived from a parent game — the client
     * falls back to that position's default.
     */
    colorId?: string;
    /**
     * The team's captain, which the host can change during the Match.
     * Absent means no captain: the team's turns rotate automatically.
     */
    captainParticipantId?: string;
    clock: LiveSessionClockSnapshot;
  }>;
  participants: Array<{
    id: string;
    displayName: string;
    role: "controller" | "team-player" | "observer";
    teamId?: string;
    ready: boolean;
    joinedAt: string;
    connected: boolean;
    connectedDeviceCount: number;
    lastSeenAt: string;
    presence: "connected" | "temporarily-disconnected" | "stale" | "removed";
    device?: { label?: string; platform?: string };
    /** The cosmic character they picked on their phone. */
    avatarKey?: string;
  }>;
  readiness: {
    canMarkSessionReady: boolean;
    readyPlayers: number;
    totalPlayers: number;
    readyTeamIds: string[];
  };
  gameplay?: GameplayRuntimeSnapshot;
  match?: LiveSessionMatchSnapshot;
  /**
   * The game the host opened after this one. A phone that sees it moves itself
   * across (`followNextLiveSession`) instead of scanning a new code.
   */
  nextSessionId?: string;
  result?: {
    reason: string;
    winnerTeamId?: string;
    finishedAt: string;
    metadata?: Record<string, string | number | boolean>;
  };
  bombResult?: {
    winnerTeamId: string;
    winnerTeamName: string;
    loserTeamId: string;
    loserTeamName: string;
    completionReason: "time_expired" | "items_completed";
    finalRemainingTimes: Record<string, number>;
  };
  availableActions: string[];
  createdAt: string;
  startedAt?: string;
  countdownEndsAt?: string;
  lastTransitionAt: string;
  expiresAt: string;
}

export interface GameplayRuntimeSnapshot {
  /**
   * The next few media files, sent to the shared screen only, so the next
   * picture is decoded before it is due. Absent on every phone, for every other
   * challenge, and with an older server.
   */
  upcomingMedia?: ReadonlyArray<{ type: "image" | "audio"; url: string }>;
  /**
   * The authored item on screen now, as the content engine knows it.
   *
   * Absent for a mechanic whose round is not a single authored question — the
   * shared verdict control simply does not appear there.
   */
  currentContentItemId?: string;
  /**
   * The Scope the question on screen was drawn from — its public name only.
   *
   * A question reads differently by Scope: «مين فاز بنهائي 2014؟» has one answer
   * in أبطال أوروبا and another in كأس العالم, and the player is looking at a
   * sentence on its own. The challenge card stamps this on its top edge
   * (`ScopeTab`). Absent for an older session, or a challenge whose round is not
   * one Scope's question: the tab is then not drawn at all.
   */
  scope?: { name: string } | null;
  runtimeId: string;
  sessionId: string;
  status:
    | "initialized"
    | "awaiting-round"
    | "round-active"
    | "round-paused"
    | "between-rounds"
    | "completed"
    | "cancelled";
  revision: number;
  mode: { key: string; version: number; stateSchemaVersion: number };
  modeState: Record<string, string | number | boolean | null>;
  /**
   * Fair-start multi-surface shell: present only while a multi-surface mechanic
   * (RYO) is still awaiting activation. Carries this actor's safe surface
   * capability — never participant ids, teams, question content, or answers.
   */
  presentationSurface?: {
    running: boolean;
    /**
     * Whether this actor is one of the surfaces the server is waiting on.
     * Absent when the mechanic declares no required set, in which case any
     * valid actor's acknowledgement activates the presentation.
     */
    required?: boolean;
    capability?: "shared" | "answering" | "decision";
    /**
     * The server-issued recurring presentation generation, present only while a
     * recurring presentation is prepared. The surface echoes it verbatim on its
     * acknowledgement; the client never invents or increments a generation.
     */
    generation?: number;
    /**
     * The clip this surface is being asked to be ready for.
     *
     * Projected only to the `shared` capability — the surface that plays it —
     * and only while a presentation is held. A barrier that hid the asset it
     * was waiting on would be readiness in name only: the screen would
     * acknowledge, the clock would start, and the buffering would happen
     * afterwards. Nothing else about the item travels with it.
     */
    preloadAudioUrl?: string;
    /** The same, for a question that opens with a video clip. */
    preloadVideoUrl?: string;
    preloadImageUrl?: string;
    /**
     * Which question is being held, counted from one. Held state is otherwise
     * redacted wholesale, so without this the waiting screen could only ever
     * name question 1 — which is wrong the moment an audio item 2 or 3 holds.
     */
    itemOrdinal?: number;
    /**
     * Why the barrier is stuck, when it is. A reason keyword only — it renders
     * on a television in front of both teams, so it names the class of failure
     * and nothing about the asset. `canRetry` is the server's answer to whether
     * THIS actor may act on it, so phones see the message and the host gets the
     * control.
     */
    failure?: {
      reason: "media-unavailable" | "autoplay-blocked" | "readiness-timeout";
      canRetry: boolean;
    };
  };
  activeRound?: {
    id: string;
    sequence: number;
    status: "pending" | "active" | "paused" | "completed" | "cancelled";
    activeTeamId?: string;
    activeParticipantId?: string;
    modeState: Record<string, string | number | boolean | null>;
    transitionRevision: number;
    createdAt: string;
    startedAt?: string;
    pausedAt?: string;
    resumedAt?: string;
    interaction?: {
      id: string;
      revision: number;
      status:
        | "prepared"
        | "open"
        | "closed"
        | "adjudicating"
        | "resolved"
        | "cancelled"
        | "expired";
      prompt?: {
        id: string;
        type: string;
        schemaVersion: number;
        payload: Record<string, string | number | boolean | null>;
        visibleFrom?: string;
        deadlineAt?: string;
        metadata: Record<string, string | number | boolean | null>;
      };
      submissions: Array<{
        id: string;
        status: string;
        payload: Record<string, string | number | boolean | null>;
        receivedAt: string;
      }>;
      outcome?: {
        type: string;
        schemaVersion: number;
        payload: Record<string, string | number | boolean | null>;
        completionReason: string;
      };
    };
  };
  round?: { id: string; status: string };
  currentItem?: {
    id: string;
    index: number;
    totalItems: number;
    media?: {
      type: "none" | "image" | "audio";
      url?: string;
      altText?: string;
    };
    image?: { url: string; altText?: string };
  };
  prompt?: string;
  activeTeamId?: string;
  completedRounds: Array<{
    id: string;
    sequence: number;
    completedAt: string;
    completionReason: string;
  }>;
  transitions: Array<{
    revision: number;
    type: string;
    roundId?: string;
    timestamp: string;
  }>;
  availableActions: string[];
  serverTimestamp: string;
  /**
   * «اقرأ خصمك»: this player's own pick, on their own phone and nowhere else.
   * Absent for everyone else and once the question is resolved.
   */
  ryoOwnChoice?: {
    role: "answering" | "deciding";
    optionId?: string;
    secret?: string;
    answerSent?: boolean;
    decision?: "trust" | "steal";
  };
  /**
   * «اقرأ خصمك»: who moves the room on from a resolved question — the
   * answering team's captain, or its answerer when the captain is away. `null`
   * when nobody on that team is present; absent outside the reveal hold and in
   * every other mechanic.
   */
  ryoNavigator?: {
    teamId: string;
    participantId: string;
    isCaptain: boolean;
  } | null;
  /**
   * Who moves the room on while an advance is pending (RYO between items,
   * «مين أقرب» revealed): that team's captain, or the next connected player
   * in turn. `null` when nobody on that team is connected; absent otherwise.
   */
  navigator?: {
    teamId: string;
    participantId: string;
    isCaptain: boolean;
  } | null;
}

export type LiveSessionJoinPolicy = "explicit" | "balanced" | "host-assigned";

export interface LiveSessionJoinAccess {
  joinCode: string;
  assignmentPolicy: LiveSessionJoinPolicy;
  teamScopeId?: string;
  maximumParticipantCount?: number;
  teamCapacity?: number;
  createdAt: string;
  expiresAt: string;
  revokedAt?: string;
  enabled: boolean;
}

export interface LiveSessionJoinMetadata {
  available: true;
  mode: { key: string; version: number };
  status: LiveSessionStatus;
  assignmentPolicy: LiveSessionJoinPolicy;
  teams: Array<{
    id: string;
    name: string;
    colorId?: string;
    /** How many players are on it already, so the phone can nudge the smaller side. */
    playerCount?: number;
    /** The characters already on this side. */
    avatarKeys?: string[];
    /** Their names, in a game on phones only. */
    playerNames?: string[];
  }>;
  /** Characters already worn in this room; choosing one of these is refused. */
  takenAvatarKeys?: string[];
  /** Most players a side takes (6). */
  teamCapacity?: number;
  /** Most players the room takes (12). */
  maximumParticipantCount?: number;
  /** Players in the room now. */
  playerCount?: number;
  /** There is a call in this room: the tap that joins asks for the microphone. */
  voice?: true;
  expiresAt: string;
}

export interface ParticipantCredential {
  credential: string;
  credentialExpiresAt: string;
  participantId: string;
  sessionId: string;
  snapshot: LiveSessionSnapshot;
  /**
   * Set on this phone only, never by the server: it moved here by following the
   * host from an earlier game, so the code in its URL opens that earlier game.
   */
  followed?: true;
}

export type LiveSessionConnectionState =
  "connecting" | "connected" | "disconnected" | "reconnecting" | "error";

export interface LiveSessionError {
  code: string;
  message: string;
}
