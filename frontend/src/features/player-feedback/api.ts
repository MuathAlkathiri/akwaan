import { useQuery } from "@tanstack/react-query";

import apiClient from "@/lib/api/client";
import {
  getOverlapContentItem,
  getOverlapScope,
} from "@/features/content-engine-review/api";

import type { DefectSignal, SignalTally } from "./model";

/** How many of the newest reports the defect list reads. */
export const DEFECT_LIMIT = 300;

const keys = {
  tallies: ["admin", "content-signals", "tallies"] as const,
  defects: ["admin", "content-signals", "defects", DEFECT_LIMIT] as const,
  item: (id: string) => ["admin", "content-signals", "item", id] as const,
  scope: (id: string) => ["admin", "content-signals", "scope", id] as const,
};

// These two answer bare arrays, not the `{ data }` envelope.
export const useSignalTallies = () =>
  useQuery({
    queryKey: keys.tallies,
    queryFn: async () => (await apiClient.get<SignalTally[]>("/content-signals/tallies")).data,
  });

export const useDefectSignals = () =>
  useQuery({
    queryKey: keys.defects,
    queryFn: async () =>
      (
        await apiClient.get<DefectSignal[]>("/content-signals/defects", {
          params: { limit: DEFECT_LIMIT },
        })
      ).data,
  });

/** The question behind a report. A deleted one answers 404: shown as such, never retried. */
export const useReportedQuestion = (id: string) =>
  useQuery({
    queryKey: keys.item(id),
    queryFn: () => getOverlapContentItem(id),
    retry: false,
    staleTime: 5 * 60_000,
  });

export const useScopeName = (id: string | undefined) =>
  useQuery({
    queryKey: keys.scope(id ?? ""),
    queryFn: () => getOverlapScope(id!),
    enabled: Boolean(id),
    retry: false,
    staleTime: 10 * 60_000,
    select: (scope) => scope.name,
  });

/** The same tallies as a spreadsheet, fetched with the admin's token. */
export async function downloadTalliesCsv(): Promise<void> {
  const response = await apiClient.get<Blob>("/content-signals/tallies.csv", {
    responseType: "blob",
  });
  const url = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = `akwaan-player-signals-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
