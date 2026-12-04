import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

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

function useActivity<T, F extends string>(
  path: string,
  filter: F,
  includeAdmins: boolean,
  accountId?: string,
) {
  return useInfiniteQuery({
    queryKey: ["admin", "activity", path, filter, includeAdmins, accountId ?? null],
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) =>
      (
        await apiClient.get<{ data: Page<T> }>(path, {
          params: {
            filter,
            includeAdmins,
            ...(accountId ? { accountId } : {}),
            ...(pageParam ? { before: pageParam } : {}),
          },
        })
      ).data.data,
    getNextPageParam: (last) => last.nextBefore ?? undefined,
  });
}

/** `accountId` narrows the list to one account's rows (its profile). */
export const usePurchases = (filter: PurchaseFilter, includeAdmins: boolean, accountId?: string) =>
  useActivity<AdminPurchase, PurchaseFilter>("/admin/purchases", filter, includeAdmins, accountId);

export const useAdminMatches = (filter: MatchFilter, includeAdmins: boolean, accountId?: string) =>
  useActivity<AdminMatch, MatchFilter>("/admin/matches", filter, includeAdmins, accountId);

export interface AccountProfile {
  account: ActivityAccount & { createdAt: string | null };
  purchases: { paid: number; paidHalalas: number; lastPaidAt: string | null };
  matches: { total: number; completed: number; active: number; lastStartedAt: string | null };
}

export const useAccountProfile = (accountId: string) =>
  useQuery({
    queryKey: ["admin", "account", accountId],
    queryFn: async () =>
      (await apiClient.get<{ data: AccountProfile }>(`/admin/accounts/${accountId}`)).data.data,
    retry: false,
  });

/** One account on the users list, with the four figures beside its name. */
export interface AdminUserRow {
  account: ActivityAccount & { createdAt: string | null };
  balance: number;
  matches: { completed: number; lastStartedAt: string | null };
  purchases: { paid: number; paidHalalas: number };
  /** Latest Match, payment or balance change; sign-up when none. */
  lastActiveAt: string | null;
}

export const adminUsersKey = ["admin", "users"] as const;

/** Newest sign-up first, 50 a page; `query` is searched by the server. */
export const useAdminUsers = (query: string) =>
  useInfiniteQuery({
    queryKey: [...adminUsersKey, query],
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) =>
      (
        await apiClient.get<{ data: { items: AdminUserRow[]; nextCursor: string | null } }>(
          "/admin/users",
          {
            params: {
              ...(query ? { q: query } : {}),
              ...(pageParam ? { cursor: pageParam } : {}),
            },
          },
        )
      ).data.data,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    retry: false,
  });
