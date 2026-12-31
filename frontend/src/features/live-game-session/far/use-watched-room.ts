"use client";

import { useQuery } from "@tanstack/react-query";
import { resolveViewerLink } from "./viewer-link-api";

/** Why a link opens nothing. `unreachable` may pass; the others are final. */
export type FarProblem = "gone" | "over" | "unreachable";

export function farProblemOf(error: unknown): FarProblem {
  const status = (error as { response?: { status?: number } })?.response
    ?.status;
  if (status === 410) return "over";
  return status === 404 || status === 401 ? "gone" : "unreachable";
}

/** The room a far friend's link opens. */
export function useWatchedRoom(token: string) {
  const query = useQuery({
    queryKey: ["live-session-viewer", token],
    queryFn: () => resolveViewerLink(token),
    retry: (failures, error) =>
      failures < 2 && farProblemOf(error) === "unreachable",
    staleTime: 60_000,
    // A link that dies while its copy is open is told so by the socket.
    refetchOnWindowFocus: false,
  });
  return {
    room: query.data,
    problem: query.isError ? farProblemOf(query.error) : undefined,
    retry: () => void query.refetch(),
  };
}
