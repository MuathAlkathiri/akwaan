import apiClient from "@/lib/api/client";
import type {
  LiveSessionSnapshot,
  ParticipantCredential,
} from "@/features/live-game-session/model";

/** «أكوان مصغّر»: a one-World Match on two phones, with no account. */
export interface MiniMatchStatus {
  enabled: boolean;
  /** The Worlds that can be played this way; the rest read «قريب». */
  worldSlugs: string[];
  /** The room has a call: the tap that opens it asks for the microphone. */
  voice?: true;
}

export async function getMiniMatchStatus(): Promise<MiniMatchStatus> {
  return (await apiClient.get<MiniMatchStatus>("/mini-match")).data;
}

/** Four Scopes this phone can play all four challenges from. */
export async function drawMiniMatchScopes(worldId: string): Promise<string[]> {
  const response = await apiClient.post<{ selectedScopeIds: string[] }>(
    "/mini-match/scopes",
    { phoneId: miniMatchPhoneId(), worldId },
  );
  return response.data.selectedScopeIds;
}

export async function openMiniMatch(input: {
  phoneId: string;
  worldId: string;
  selectedScopeIds: string[];
  displayName: string;
  avatarKey?: string;
  requestId: string;
}): Promise<ParticipantCredential & { joinCode: string }> {
  const response = await apiClient.post<
    ParticipantCredential & { joinCode: string }
  >("/mini-match", input);
  return response.data;
}

const PHONE_KEY = "akwaan.mini-match.phone";

/** A random id this phone keeps, so its questions do not repeat. */
export function miniMatchPhoneId(): string {
  const kept = window.localStorage.getItem(PHONE_KEY);
  if (kept) return kept;
  const id = crypto.randomUUID();
  window.localStorage.setItem(PHONE_KEY, id);
  return id;
}

/** What a player of a mini match may ask for, signed with their credential. */
export async function sendMiniMatch(
  sessionId: string,
  credential: string,
  action: "begin" | "scopes" | "continue" | "end",
  body: Record<string, unknown> = {},
): Promise<LiveSessionSnapshot> {
  const response = await apiClient.post<LiveSessionSnapshot>(
    `/live-game-sessions/${sessionId}/mini-match/${action}`,
    body,
    {
      headers: { Authorization: `Bearer ${credential}` },
      skipAuthRedirect: true,
    },
  );
  return response.data;
}
