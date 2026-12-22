import { useQuery } from "@tanstack/react-query";

import { getInbox } from "./api";

/** The whole inbox, shared by the page and the number beside its menu link. */
export const INBOX_QUERY = {
  queryKey: ["content-engine-inbox"] as const,
  queryFn: () => getInbox({}),
};

/** How many questions wait for the owner; undefined until known, and on error. */
export function useInboxCount(): number | undefined {
  const { data } = useQuery({
    ...INBOX_QUERY,
    staleTime: 60_000,
    retry: false,
    select: ({ counts }) => counts.ready + counts.publish_failed + counts.needs_work,
  });
  return data;
}
