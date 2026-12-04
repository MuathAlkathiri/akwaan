import { useInfiniteQuery } from "@tanstack/react-query";

import apiClient from "@/lib/api/client";

/** The server's activity lists, as they answer. Newest first. */
export interface ActivityAccount {
  accountId: string;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  isAdmin: boolean;
}

export type PurchaseState = "paid" | "unfinished" | "pending";
export type PurchaseFilter = "all" | "paid" | "unfinished";

export interface AdminPurchase {
  providerPaymentId: string;
  provider: string;
  packId: string;
  amountHalalas: number;
  listPriceHalalas: number | null;
  discountCode: string | null;
  createdAt: string;
  fulfilledAt: string | null;
  state: PurchaseState;
  account: ActivityAccount;
}

export type MatchFilter = "all" | "active" | "stuck" | "completed" | "cancelled";

export interface AdminMatch {
  matchId: string;
  liveSessionId: string;
  status: string;
  stage: string;
  stageEnteredAt: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  worldIds: string[];
  teams: Array<{ id: string; name: string; score: number }>;
  challengesPlayed: number;
  stuck: boolean;
  idleMinutes: number | null;
  account: ActivityAccount | null;
}

interface Page<T> {
  items: T[];
  nextBefore: string | null;
}

function useActivity<T, F extends string>(path: string, filter: F, includeAdmins: boolean) {
  return useInfiniteQuery({
    queryKey: ["admin", "activity", path, filter, includeAdmins],
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) =>
      (
        await apiClient.get<{ data: Page<T> }>(path, {
          params: { filter, includeAdmins, ...(pageParam ? { before: pageParam } : {}) },
        })
      ).data.data,
    getNextPageParam: (last) => last.nextBefore ?? undefined,
  });
}

export const usePurchases = (filter: PurchaseFilter, includeAdmins: boolean) =>
  useActivity<AdminPurchase, PurchaseFilter>("/admin/purchases", filter, includeAdmins);

export const useAdminMatches = (filter: MatchFilter, includeAdmins: boolean) =>
  useActivity<AdminMatch, MatchFilter>("/admin/matches", filter, includeAdmins);
