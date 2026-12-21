import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import apiClient from "@/lib/api/client";

/** One row of the server's `GET /admin/voice-clips`. Newest first. */
export interface VoiceClip {
  id: string;
  sessionId: string;
  itemId: string;
  prompt: string;
  worldId: string | null;
  scopeId: string | null;
  scopeName: string | null;
  /** Null when the judge could not score the item. */
  score: number | null;
  durationMs: number | null;
  mimeType: string;
  consentAt: string;
  consentVersion: string;
}

const PAGE = 50;
const KEY = ["admin", "voice-clips"];

export const useVoiceClips = () =>
  useInfiniteQuery({
    queryKey: KEY,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) =>
      (
        await apiClient.get<{ data: VoiceClip[] }>("/admin/voice-clips", {
          params: { limit: PAGE, ...(pageParam ? { before: pageParam } : {}) },
        })
      ).data.data,
    getNextPageParam: (last) =>
      last.length === PAGE ? last[last.length - 1].consentAt : undefined,
  });

export const useDeleteVoiceClip = () => {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/admin/voice-clips/${id}`),
    onSettled: () => queries.invalidateQueries({ queryKey: KEY }),
  });
};

/** The recording as an object URL; the caller revokes it. */
export async function voiceClipUrl(id: string): Promise<string> {
  const response = await apiClient.get<Blob>(`/admin/voice-clips/${id}/audio`, {
    responseType: "blob",
  });
  return URL.createObjectURL(response.data);
}
