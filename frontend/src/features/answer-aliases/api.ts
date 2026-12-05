import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import apiClient from "@/lib/api/client";

import type { AliasInput, AnswerAlias } from "./model";

const BASE = "/admin/content-engine/answer-aliases";

export const aliasesKey = (worldId: string) => ["admin", "answer-aliases", worldId] as const;

async function unwrap<T>(request: Promise<{ data: { data: T } }>): Promise<T> {
  return (await request).data.data;
}

export const useAnswerAliases = (worldId: string | undefined) =>
  useQuery({
    queryKey: aliasesKey(worldId ?? ""),
    queryFn: () => unwrap<AnswerAlias[]>(apiClient.get(`${BASE}/${worldId}`)),
    enabled: Boolean(worldId),
  });

export function useSaveAnswerAlias(worldId: string) {
  const client = useQueryClient();
  return useMutation({
    // Only the spellings and the note are sent: an edit keeps the reviewed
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
