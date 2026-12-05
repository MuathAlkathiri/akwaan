import { useQuery } from "@tanstack/react-query";

import { getAuthoringOptions } from "@/features/content-engine-review/api";
import apiClient from "@/lib/api/client";

/** The server's `GET /admin/system-health`, as it answers. */
export interface SystemHealth {
  checkedAt: string;
  server: { commit: string | null; startedAt: string };
  database: { ok: boolean; pingMs: number | null };
  payments: {
    secretKeyConfigured: boolean;
    webhookSecretConfigured: boolean;
    lastPaidAt: string | null;
  };
  play: { lastMatchStartedAt: string | null };
}

export const useSystemHealth = () =>
  useQuery({
    queryKey: ["admin", "system-health"],
    queryFn: async () =>
      (await apiClient.get<{ data: SystemHealth }>("/admin/system-health")).data
        .data,
    refetchInterval: 60_000,
    retry: false,
  });

/** Whether the engine can generate, and why not: the studio's own reading. */
export const useEngineReadiness = () =>
  useQuery({
    queryKey: ["admin", "system-health", "engine"],
    queryFn: async () => (await getAuthoringOptions()).engine,
    refetchInterval: 60_000,
    retry: false,
  });
