import apiClient from "@/lib/api/client";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";
import type { MatchSlotKey } from "@/features/live-game-session/match/types";

/**
 * The production unified Match surface.
 *
 * One request creates the whole Match: three configured occurrences with four
 * Scopes each. The server validates all of it atomically, resolves the coin toss,
 * initialises the twelve board positions, and answers with the authoritative
 * snapshot already at its board stage. There is no follow-up command.
 */

export interface ConfiguredOccurrenceRequest {
  occurrenceIndex: number;
  worldId: string;
  /** Exactly four distinct Scope ids of that occurrence's World. */
  selectedScopeIds: string[];
}

export interface CreateUnifiedMatchRequest {
  occurrences: ConfiguredOccurrenceRequest[];
}

export async function createUnifiedMatch(
  sessionId: string,
  request: CreateUnifiedMatchRequest,
): Promise<LiveSessionSnapshot> {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/match/unified`,
    request,
  );
  return response.data;
}

/**
 * Plays a finished Match again in this session with the same board and the same
 * questions in every position (owner, 2026-12-21). Free; the server checks the
 * finished Match belongs to this account.
 */
export async function replayFinishedMatch(
  sessionId: string,
  sourceMatchId: string,
): Promise<LiveSessionSnapshot> {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/match/unified/replay`,
    { sourceMatchId },
  );
  return response.data;
}

/**
 * Replaces one World's four Scopes while the room is still waiting (owner,
 * 2026-12-25). Free. The server refuses it once the room has begun, and for a
 * replay, whose questions are fixed.
 */
export async function changeOccurrenceScopes(input: {
  sessionId: string;
  expectedMatchRevision: number;
  occurrenceIndex: number;
  selectedScopeIds: string[];
  /** The same for every send of one choice, so a repeat changes nothing. */
  commandId: string;
}): Promise<LiveSessionSnapshot> {
  const { sessionId, ...body } = input;
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/match/unified/occurrences/scopes`,
    body,
  );
  return response.data;
}

/**
 * Holds one board position without starting it.
 *
 * For a phone-required mechanic this is what a tile click does: the server reserves
 * the position, hands back the session's join code, and reports what the mechanic
 * needs. No runtime is created.
 */
export async function prepareUnifiedChallenge(input: {
  sessionId: string;
  expectedMatchRevision: number;
  occurrenceIndex: number;
  slotKey: string;
  selectingTeamId?: string;
  commandId?: string;
}): Promise<LiveSessionSnapshot> {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${input.sessionId}/match/unified/challenges/prepare`,
    {
      commandId: input.commandId ?? crypto.randomUUID(),
      expectedMatchRevision: input.expectedMatchRevision,
      occurrenceIndex: input.occurrenceIndex,
      slotKey: input.slotKey,
      ...(input.selectingTeamId
        ? { selectingTeamId: input.selectingTeamId }
        : {}),
    },
  );
  return response.data;
}

/** Abandons a prepared position. Consumes nothing and changes no turn. */
export async function cancelUnifiedPreflight(input: {
  sessionId: string;
  expectedMatchRevision: number;
  commandId?: string;
}): Promise<LiveSessionSnapshot> {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${input.sessionId}/match/unified/challenges/cancel`,
    {
      commandId: input.commandId ?? crypto.randomUUID(),
      expectedMatchRevision: input.expectedMatchRevision,
    },
  );
  return response.data;
}

/**
 * Leaves the challenge result screen.
 *
 * The one transition out of `challenge_result`: back to the board, or on to the
 * end of the Match. It awards nothing — every point was recorded when the
 * challenge resolved — so a double click or a retry cannot move a score.
 */
export async function continueFromChallengeResult(input: {
  sessionId: string;
  expectedMatchRevision: number;
  /** Reused across retries of the same click, so a replay changes nothing. */
  commandId?: string;
}): Promise<LiveSessionSnapshot> {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${input.sessionId}/match/unified/challenges/continue`,
    {
      commandId: input.commandId ?? crypto.randomUUID(),
      expectedMatchRevision: input.expectedMatchRevision,
    },
  );
  return response.data;
}

async function sendBoardCommand(
  sessionId: string,
  path: "double" | "score" | "turn",
  body: Record<string, unknown>,
): Promise<LiveSessionSnapshot> {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/match/unified/${path}`,
    body,
  );
  return response.data;
}

export function armUnifiedMatchDouble(input: {
  sessionId: string;
  expectedMatchRevision: number;
  teamId: string;
  commandId?: string;
}): Promise<LiveSessionSnapshot> {
  return sendBoardCommand(input.sessionId, "double", {
    commandId: input.commandId ?? crypto.randomUUID(),
    expectedMatchRevision: input.expectedMatchRevision,
    teamId: input.teamId,
  });
}

export function adjustUnifiedMatchScore(input: {
  sessionId: string;
  expectedMatchRevision: number;
  teamId: string;
  delta: 1 | -1;
  commandId?: string;
}): Promise<LiveSessionSnapshot> {
  return sendBoardCommand(input.sessionId, "score", {
    commandId: input.commandId ?? crypto.randomUUID(),
    expectedMatchRevision: input.expectedMatchRevision,
    teamId: input.teamId,
    delta: input.delta,
  });
}

export function switchUnifiedMatchTurn(input: {
  sessionId: string;
  expectedMatchRevision: number;
  commandId?: string;
}): Promise<LiveSessionSnapshot> {
  return sendBoardCommand(input.sessionId, "turn", {
    commandId: input.commandId ?? crypto.randomUUID(),
    expectedMatchRevision: input.expectedMatchRevision,
  });
}

/** The host moves a player to the other team, between challenges only. */
export async function moveMatchPlayer(input: {
  sessionId: string;
  participantId: string;
  teamId: string;
  expectedMatchRevision: number;
}): Promise<LiveSessionSnapshot> {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${input.sessionId}/match/unified/players/${input.participantId}/team`,
    {
      commandId: crypto.randomUUID(),
      expectedMatchRevision: input.expectedMatchRevision,
      teamId: input.teamId,
    },
  );
  return response.data;
}

/**
 * «العودة إلى اللوحة»: puts the challenge in play aside, whole. Nothing is
 * cancelled; reopening its position resumes it — same questions, same round,
 * same scores.
 */
export async function pauseActiveChallenge(input: {
  sessionId: string;
  expectedMatchRevision: number;
  commandId?: string;
}): Promise<LiveSessionSnapshot> {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${input.sessionId}/match/unified/challenges/pause`,
    {
      commandId: input.commandId ?? crypto.randomUUID(),
      expectedMatchRevision: input.expectedMatchRevision,
    },
  );
  return response.data;
}

/** Reopens the paused position where it was left. */
export async function resumePausedChallenge(input: {
  sessionId: string;
  expectedMatchRevision: number;
  occurrenceIndex: number;
  slotKey: MatchSlotKey;
  commandId?: string;
}): Promise<LiveSessionSnapshot> {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${input.sessionId}/match/unified/challenges/resume`,
    {
      commandId: input.commandId ?? crypto.randomUUID(),
      expectedMatchRevision: input.expectedMatchRevision,
      occurrenceIndex: input.occurrenceIndex,
      slotKey: input.slotKey,
    },
  );
  return response.data;
}

/**
 * Aborts a legitimately active challenge and returns the authoritative board
 * snapshot. Navigation never releases gameplay ownership by itself.
 */
export async function abortActiveChallenge(input: {
  sessionId: string;
  expectedSessionRevision: number;
  expectedRuntimeRevision: number;
  commandId?: string;
}): Promise<LiveSessionSnapshot> {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${input.sessionId}/runtime/cancel`,
    {
      commandId: input.commandId ?? crypto.randomUUID(),
      expectedSessionRevision: input.expectedSessionRevision,
      expectedRuntimeRevision: input.expectedRuntimeRevision,
    },
  );
  return response.data;
}

/**
 * Launches one board position.
 *
 * The request names a position and nothing else — no ContentItem id, because the
 * server draws the content from that occurrence's own Scope pool. There is
 * deliberately no way to express a content choice from here.
 */
export async function launchUnifiedChallenge(input: {
  sessionId: string;
  expectedMatchRevision: number;
  occurrenceIndex: number;
  slotKey: string;
  /** The team whose turn it is; the server refuses any other. */
  selectingTeamId?: string;
  /** Reused across retries of the same click, so a replay changes nothing. */
  commandId?: string;
}): Promise<LiveSessionSnapshot> {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${input.sessionId}/match/unified/challenges/launch`,
    {
      commandId: input.commandId ?? crypto.randomUUID(),
      expectedMatchRevision: input.expectedMatchRevision,
      occurrenceIndex: input.occurrenceIndex,
      slotKey: input.slotKey,
      ...(input.selectingTeamId
        ? { selectingTeamId: input.selectingTeamId }
        : {}),
    },
  );
  return response.data;
}

/** Leaves the lobby. Both steps carry the revision they were decided on. */
export async function markLiveSessionReady(
  sessionId: string,
  expectedRevision: number,
): Promise<LiveSessionSnapshot> {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/ready`,
    { commandId: crypto.randomUUID(), expectedRevision },
  );
  return response.data;
}

export async function startLiveSession(
  sessionId: string,
  expectedRevision: number,
): Promise<LiveSessionSnapshot> {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/start`,
    { commandId: crypto.randomUUID(), expectedRevision },
  );
  return response.data;
}

/**
 * The picker's phone chooses the next challenge. From a challenge result the
 * server moves to the board and prepares the position in one step; the answer
 * is the session snapshot at its preflight.
 */
export async function pickNextChallenge(
  sessionId: string,
  credential: string,
  input: {
    commandId: string;
    expectedMatchRevision: number;
    occurrenceIndex: number;
    slotKey: string;
  },
) {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/match/unified/challenges/pick`,
    input,
    {
      headers: { Authorization: `Bearer ${credential}` },
      skipAuthRedirect: true,
    },
  );
  return response.data;
}

/** The picker's phone starts the challenge it prepared. */
export async function startPickedChallenge(
  sessionId: string,
  credential: string,
  input: { commandId: string; expectedMatchRevision: number },
) {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/match/unified/challenges/start`,
    input,
    {
      headers: { Authorization: `Bearer ${credential}` },
      skipAuthRedirect: true,
    },
  );
  return response.data;
}
