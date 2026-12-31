import apiClient from "@/lib/api/client";

/** The room's link for a friend who is far away, as the host reads it. */
export interface ViewerLink {
  token: string;
}

const path = (sessionId: string) =>
  `/live-game-sessions/${sessionId}/viewer-link`;

export async function getViewerLink(sessionId: string) {
  const response = await apiClient.get<{ link: ViewerLink | null }>(
    path(sessionId),
  );
  return response.data.link;
}

/** The room's one link: the one already open, or a new one. */
export async function openViewerLink(sessionId: string) {
  const response = await apiClient.post<{ link: ViewerLink }>(path(sessionId));
  return response.data.link;
}

/** Closes the link and every copy open on it. */
export async function turnOffViewerLink(sessionId: string) {
  await apiClient.delete(path(sessionId));
}

export interface WatchedRoom {
  sessionId: string;
  /** Absent when the room no longer takes players. */
  joinCode?: string;
}

/** What a link opens. The token goes in a header, never in an address. */
export async function resolveViewerLink(token: string) {
  const response = await apiClient.get<WatchedRoom>("/live-session-viewer", {
    headers: { Authorization: `Bearer ${token}` },
    skipAuthRedirect: true,
  });
  return response.data;
}

export const farPageUrl = (token: string) =>
  `${window.location.origin}/far/${token}`;
