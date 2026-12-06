import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import apiClient from "@/lib/api/client";

import type { CharacterImportEntry } from "./import-file";
import type { AliasFilter, AliasInput, AnswerAlias } from "./model";

const BASE = "/admin/content-engine/answer-aliases";

export const aliasesKey = (worldId: string) => ["admin", "answer-aliases", worldId] as const;

async function unwrap<T>(request: Promise<{ data: { data: T } }>): Promise<T> {
  return (await request).data.data;
}

export const useAnswerAliases = (
  worldId: string | undefined,
  filter: AliasFilter = { scopeId: "", kind: "" },
) =>
  useQuery({
    queryKey: [...aliasesKey(worldId ?? ""), filter.scopeId, filter.kind],
    queryFn: () =>
      unwrap<AnswerAlias[]>(
        apiClient.get(`${BASE}/${worldId}`, {
          params: {
            ...(filter.scopeId ? { scopeId: filter.scopeId } : {}),
            ...(filter.kind ? { kind: filter.kind } : {}),
          },
        }),
      ),
    enabled: Boolean(worldId),
  });

export function useSaveAnswerAlias(worldId: string) {
  const client = useQueryClient();
  return useMutation({
    // Spellings, note, kind and Scopes are sent: an edit keeps the reviewed
    // equivalences the server already holds.
    mutationFn: ({ aliasId, input }: { aliasId?: string; input: AliasInput }) =>
      aliasId
        ? unwrap<AnswerAlias>(apiClient.put(`${BASE}/${worldId}/${aliasId}`, input))
        : unwrap<AnswerAlias>(apiClient.post(`${BASE}/${worldId}`, input)),
    onSuccess: () => client.invalidateQueries({ queryKey: aliasesKey(worldId) }),
  });
}

export function useDeleteAnswerAlias(worldId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (aliasId: string) => unwrap(apiClient.delete(`${BASE}/${worldId}/${aliasId}`)),
    onSuccess: () => client.invalidateQueries({ queryKey: aliasesKey(worldId) }),
  });
}

export function useImportAnswerAliases(worldId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (rows: CharacterImportEntry[]) => {
      const data = new FormData();
      data.append("entries", new Blob([JSON.stringify(rows)], { type: "application/json" }), "entries.json");
      return unwrap<{ imported: number; skipped: number }>(apiClient.post(`${BASE}/${worldId}/import`, data));
    },
    onSuccess: () => client.invalidateQueries({ queryKey: aliasesKey(worldId) }),
  });
}
