import { useInfiniteQuery } from "@tanstack/react-query";

import apiClient from "@/lib/api/client";

/** The server's `GET /admin/audit-log`, as it answers. Newest first. */
export type AuditArea = "content" | "engine" | "sales" | "accounts";
export type AuditOutcome = "ok" | "failed";

export interface AuditActor {
  id: string;
  email: string;
  name: string;
}

export interface AuditRow {
  id: string;
  at: string;
  actor: AuditActor;
  source: "action" | "deletion";
  action: string;
  /** Arabic, read after the admin's name; null for an action not yet named. */
  label: string | null;
  area: AuditArea | null;
  outcome: AuditOutcome;
  status: number | null;
  method: string | null;
  route: string | null;
  params: Record<string, string>;
  deletion: {
    operation: string;
    entity: { kind: string; id: string; name: string };
    counts: Record<string, number>;
  } | null;
}

export interface AuditFilters {
  area: AuditArea | "all";
  outcome: AuditOutcome | "all";
  actorId: string | "all";
}

interface AuditPage {
  rows: AuditRow[];
  nextBefore: string | null;
  actors: AuditActor[];
}

export const useAuditLog = (filters: AuditFilters) =>
  useInfiniteQuery({
    queryKey: ["admin", "audit-log", filters],
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) =>
      (
        await apiClient.get<{ data: AuditPage }>("/admin/audit-log", {
          params: {
            ...(filters.area !== "all" ? { area: filters.area } : {}),
            ...(filters.outcome !== "all" ? { outcome: filters.outcome } : {}),
            ...(filters.actorId !== "all" ? { actorId: filters.actorId } : {}),
            ...(pageParam ? { before: pageParam } : {}),
          },
        })
      ).data.data,
    getNextPageParam: (last) => last.nextBefore ?? undefined,
  });
