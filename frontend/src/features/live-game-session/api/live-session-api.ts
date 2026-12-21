import apiClient from "@/lib/api/client";
import { authStorage } from "@/features/auth/storage/auth-storage";
import type {
  LiveSessionJoinAccess,
  LiveSessionJoinMetadata,
  LiveSessionJoinPolicy,
  LiveSessionSnapshot,
  ParticipantCredential,
} from "../model";

export interface CreateLiveSessionInput {
  modeKey?: string;
  modeVersion?: number;
  /** Positional: first team, then second. See `src/lib/team-palette.ts`. */
  teamColorIds?: string[];
}

export interface JoinAccessInput {
  assignmentPolicy: LiveSessionJoinPolicy;
  teamScopeId?: string;
  maximumParticipantCount?: number;
  teamCapacity?: number;
  expiresInMinutes?: number;
}

export async function createJoinAccess(
  sessionId: string,
  input: JoinAccessInput,
) {
  const response = await apiClient.post<LiveSessionJoinAccess>(
    `/live-game-sessions/${sessionId}/join-access`,
    input,
  );
  return response.data;
}

export async function getJoinAccess(sessionId: string) {
  const response = await apiClient.get<LiveSessionJoinAccess>(
    `/live-game-sessions/${sessionId}/join-access`,
  );
  return response.data;
}

export async function regenerateJoinAccess(
  sessionId: string,
  input: JoinAccessInput,
) {
  const response = await apiClient.post<LiveSessionJoinAccess>(
    `/live-game-sessions/${sessionId}/join-access/regenerate`,
    input,
  );
  return response.data;
}

export async function revokeJoinAccess(sessionId: string) {
  const response = await apiClient.post<LiveSessionJoinAccess>(
    `/live-game-sessions/${sessionId}/join-access/revoke`,
  );
  return response.data;
}

export async function resolveJoinCode(joinCode: string) {
  const response = await apiClient.get<LiveSessionJoinMetadata>(
    `/live-game-session-join/${encodeURIComponent(joinCode)}`,
    { skipAuthRedirect: true },
  );
  return response.data;
}

export async function joinLiveSession(
  joinCode: string,
  input: {
    displayName: string;
    requestedTeamId?: string;
    /** The character the player picked; omitted to let the server assign one. */
    avatarKey?: string;
    joinRequestId: string;
    device?: { label?: string; platform?: string };
  },
) {
  const response = await apiClient.post<ParticipantCredential>(
    `/live-game-session-join/${encodeURIComponent(joinCode)}`,
    input,
    { skipAuthRedirect: true },
  );
  return response.data;
}

/**
 * Moves this player into the game the host opened after theirs, with the same
 * name, character and side. Authenticated by the old game's credential; the
 * answer is a credential for the new one.
 */
export async function followNextLiveSession(credential: string) {
  const response = await apiClient.post<ParticipantCredential>(
    "/live-game-participants/follow-next",
    undefined,
    {
      headers: { Authorization: `Bearer ${credential}` },
      skipAuthRedirect: true,
    },
  );
  return response.data;
}

/**
 * Invites the players of the host's previous game into this new one. Their
 * phones move across by themselves.
 */
export async function takeOverPreviousPlayers(sessionId: string) {
  const response = await apiClient.post<{
    previousSessionId?: string;
    invitedPlayerCount: number;
  }>(`/live-game-sessions/${sessionId}/take-over-previous-players`);
  return response.data;
}

/**
 * A player moving themselves to the other team, before the Match starts
 * («بدّل فريقك»). Signed with the player's own credential; the server refuses
 * a full side.
 */
export async function chooseOwnLiveTeam(
  credential: string,
  participantId: string,
  input: { teamId: string; expectedRevision: number; commandId: string },
) {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-participants/${participantId}/team`,
    input,
    {
      headers: { Authorization: `Bearer ${credential}` },
      skipAuthRedirect: true,
    },
  );
  return response.data;
}

export async function reconnectLiveParticipant(credential: string) {
  const response = await apiClient.post<ParticipantCredential>(
    "/live-game-participants/reconnect",
    undefined,
    {
      headers: { Authorization: `Bearer ${credential}` },
      skipAuthRedirect: true,
    },
  );
  return response.data;
}

export async function setMatchDouble(
  sessionId: string,
  credential: string,
  input: {
    commandId: string;
    expectedMatchRevision: number;
    assignmentSequence: number;
    armed: boolean;
  },
) {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/match/double`,
    input,
    {
      headers: { Authorization: `Bearer ${credential}` },
      skipAuthRedirect: true,
    },
  );
  return response.data;
}

/**
 * Sends a player's verdict on the question they were just shown.
 *
 * Fire and forget by design: a tap that fails to reach the server must not
 * interrupt a game being played in a room full of people, and a verdict is
 * worth nothing beside that. The caller shows the tap as taken either way.
 */
export async function recordContentSignal(
  credential: string,
  input: { contentItemId: string; kind: "liked" | "defect" },
): Promise<void> {
  await apiClient.post("/content-signals", input, {
    headers: { Authorization: `Bearer ${credential}` },
    skipAuthRedirect: true,
  });
}

export async function assignParticipantTeam(
  sessionId: string,
  participantId: string,
  teamId: string,
  revision: number,
) {
  const response = await apiClient.patch<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/participants/${participantId}/team`,
    { teamId, expectedRevision: revision, commandId: crypto.randomUUID() },
  );
  return response.data;
}

/**
 * Name a team's captain, or pass `null` for none (automatic rotation).
 * The host can change it during the Match.
 */
export async function setTeamCaptain(
  sessionId: string,
  teamId: string,
  participantId: string | null,
  revision: number,
) {
  const response = await apiClient.patch<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/teams/${teamId}/captain`,
    { participantId, expectedRevision: revision, commandId: crypto.randomUUID() },
  );
  return response.data;
}

/** The host renaming a team. The server trims it and refuses a clash. */
export async function renameTeam(
  sessionId: string,
  teamId: string,
  name: string,
  revision: number,
) {
  const response = await apiClient.patch<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/teams/${teamId}/name`,
    { name, expectedRevision: revision, commandId: crypto.randomUUID() },
  );
  return response.data;
}

export async function removeLiveParticipant(
  sessionId: string,
  participantId: string,
  revision: number,
) {
  const response = await apiClient.delete<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/participants/${participantId}`,
    {
      data: { expectedRevision: revision, commandId: crypto.randomUUID() },
    },
  );
  return response.data;
}

export async function createGameplayRuntime(
  sessionId: string,
  sessionRevision: number,
) {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/runtime`,
    {
      commandId: crypto.randomUUID(),
      expectedSessionRevision: sessionRevision,
      modeKey: "core-round-runtime",
      modeVersion: 1,
    },
  );
  return response.data;
}

/**
 * Fair-start acknowledgement: tell the server this surface has adopted the exact
 * runtime/revision and can present the gameplay. The server activates the
 * challenge once and anchors the deadline to now.
 */
export async function acknowledgePresentationReady(
  sessionId: string,
  body: {
    commandId: string;
    expectedSessionRevision: number;
    expectedRuntimeRevision: number;
    presentationGeneration?: number;
  },
) {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/runtime/presentation-ready`,
    body,
  );
  return response.data;
}

export async function createLiveSession(input: CreateLiveSessionInput) {
  const response = await apiClient.post<{
    snapshot: LiveSessionSnapshot;
    reconnectToken: string;
  }>("/live-game-sessions", {
    modeKey: "core-timed-turns",
    modeVersion: 1,
    ...input,
  });
  return response.data;
}

/**
 * Cancels a session. Used by pre-match setup to undo a session it created when the
 * Match itself could not be created, so no orphan session is left behind.
 */
export async function cancelLiveSession(
  sessionId: string,
  expectedRevision: number,
): Promise<LiveSessionSnapshot> {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/cancel`,
    { commandId: crypto.randomUUID(), expectedRevision },
  );
  return response.data;
}

export async function getLiveSession(
  sessionId: string,
): Promise<LiveSessionSnapshot> {
  const response = await apiClient.get<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}`,
  );
  return response.data;
}

export interface ClosestVoiceMimicSubmitInput {
  roundId: string;
  audioBase64?: string;
  mimeType?: string;
  durationMs?: number;
  assignmentSequence?: number;
  skip?: boolean;
}

/**
 * The take is in. No score comes back: both appear together at the reveal. (A
 * server still on the release before this one does send a score here; it must
 * not be shown.)
 */
export interface ClosestVoiceMimicSubmitResponse {
  received?: true;
}

const PARTICIPANT_CREDENTIAL_PREFIXES = [
  "akwaan.live-participant.",
  "lammah.live-participant.",
] as const;

/**
 * Finds the active participant Bearer credential stored for `sessionId` on this
 * device, checking localStorage first and sessionStorage second.
 */
export function findParticipantCredentialForSession(
  sessionId: string,
): string | undefined {
  if (typeof window === "undefined" || !sessionId) return undefined;
  const stores: Array<Storage | undefined> = [
    window.localStorage,
    window.sessionStorage,
  ];
  for (const store of stores) {
    if (!store) continue;
    for (let i = 0; i < store.length; i += 1) {
      const storageKey = store.key(i);
      if (
        !storageKey ||
        !PARTICIPANT_CREDENTIAL_PREFIXES.some((prefix) =>
          storageKey.startsWith(prefix),
        )
      ) {
        continue;
      }
      const raw = store.getItem(storageKey);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as Partial<ParticipantCredential>;
        if (
          parsed.sessionId === sessionId &&
          typeof parsed.credential === "string" &&
          parsed.credential.length > 0 &&
          (!parsed.credentialExpiresAt ||
            Date.parse(parsed.credentialExpiresAt) > Date.now())
        ) {
          return parsed.credential;
        }
      } catch {
        // Ignore malformed entries.
      }
    }
  }
  return undefined;
}

/**
 * Resolves the appropriate Bearer token for live-session voice-mimic endpoints:
 * participant credential on phones, host JWT on the shared screen.
 */
export function resolveLiveSessionAuthToken(
  sessionId: string,
  preferParticipant: boolean,
): string | undefined {
  const participantToken = findParticipantCredentialForSession(sessionId);
  const hostToken = authStorage.getToken() ?? undefined;
  return preferParticipant
    ? (participantToken ?? hostToken)
    : (hostToken ?? participantToken);
}

/**
 * Submits a team's «تقليد الصوت» recording (or skip fallback) for AI / DSP
 * judging and authoritative score commit.
 */
export async function submitClosestVoiceMimic(
  sessionId: string,
  credential: string,
  body: ClosestVoiceMimicSubmitInput,
): Promise<ClosestVoiceMimicSubmitResponse> {
  const response = await apiClient.post<ClosestVoiceMimicSubmitResponse>(
    `/live-game-sessions/${sessionId}/closest/voice-mimic`,
    body,
    {
      headers: {
        Authorization: `Bearer ${credential}`,
        "Content-Type": "application/json",
      },
      skipAuthRedirect: true,
    },
  );
  return response.data;
}

/**
 * Fetches an ephemeral reveal audio clip with Bearer authentication and returns
 * a browser ObjectURL. Callers MUST revoke the returned URL on unmount/cleanup.
 */
export async function fetchVoiceMimicClipBlobUrl(
  sessionId: string,
  clipId: string,
  authToken?: string,
): Promise<string> {
  const response = await apiClient.get<Blob>(
    `/live-game-sessions/${sessionId}/closest/voice-mimic-clips/${encodeURIComponent(clipId)}`,
    {
      responseType: "blob",
      ...(authToken
        ? { headers: { Authorization: `Bearer ${authToken}` } }
        : {}),
      skipAuthRedirect: true,
    },
  );
  return URL.createObjectURL(response.data);
}

/**
 * The player's yes to keeping and publishing their own take. Sent for a yes
 * only: a no, or no answer, sends nothing and the take expires.
 */
export async function consentToKeepVoiceClip(
  sessionId: string,
  credential: string,
  clipId: string,
  consentVersion: string,
): Promise<void> {
  await apiClient.post(
    `/live-game-sessions/${sessionId}/closest/voice-mimic-clips/${encodeURIComponent(clipId)}/consent`,
    { consentVersion },
    {
      headers: { Authorization: `Bearer ${credential}` },
      skipAuthRedirect: true,
    },
  );
}
