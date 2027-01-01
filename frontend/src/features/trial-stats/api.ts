import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import apiClient from "@/lib/api/client";

/** Named as the backend names them (`trial-counter.domain.ts`). */
export type TrialCountEvent =
  | "open"
  | "start"
  | "finish-1"
  | "finish-2"
  | "finish-3"
  | "complete"
  | "share"
  | "reply-x"
  | "with-friends"
  | "player-won"
  | "opponent-won"
  | "draw";
export type TrialCountSource =
  "x" | "snap" | "tiktok" | "instagram" | "whatsapp" | "friends" | "other";
export type TrialTotals = Record<TrialCountEvent, number>;

/** The server's `GET /admin/trial-counters`, as it answers. */
export interface TrialStats {
  packs: string[];
  totals: TrialTotals;
  bySource: Array<{ source: TrialCountSource; totals: TrialTotals }>;
  /** Days with something counted, newest first. */
  byDay: Array<{ day: string; totals: TrialTotals }>;
}

export interface TrialStatsQuery {
  from?: string;
  to?: string;
  packId?: string;
}

export const useTrialStats = (params: TrialStatsQuery) =>
  useQuery({
    queryKey: ["admin", "trial-stats", params],
    queryFn: async () =>
      (
        await apiClient.get<{ data: TrialStats }>("/admin/trial-counters", {
          params,
        })
      ).data.data,
    refetchInterval: 60_000,
  });

/** A pack's post on X, the one its results are replies to. */
export interface TrialReplyPost {
  packId: string;
  postId: string;
}

const REPLY_POSTS = ["admin", "trial-reply-posts"];

export const useTrialReplyPosts = () =>
  useQuery({
    queryKey: REPLY_POSTS,
    queryFn: async () =>
      (
        await apiClient.get<{ data: TrialReplyPost[] }>(
          "/admin/trial-reply-posts",
        )
      ).data.data,
  });

/** An empty link takes the post away. */
export const useSaveTrialReplyPost = () => {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: ({ packId, link }: { packId: string; link: string }) =>
      apiClient.put(`/admin/trial-reply-posts/${packId}`, { link }),
    onSuccess: () => queries.invalidateQueries({ queryKey: REPLY_POSTS }),
  });
};
