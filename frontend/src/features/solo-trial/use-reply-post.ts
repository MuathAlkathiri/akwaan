import { useEffect, useState } from "react";
import { runtimeConfig } from "@/config/runtime-config";
import { isPostId } from "./result-link";

/**
 * The post on X this pack's results are replies to, as Admin set it. Nothing
 * while it loads, when there is none, and when the server cannot be asked: the
 * result then has no reply button. Asked once `needed`, ahead of the result.
 */
export function useReplyPost(
  packId: string,
  needed: boolean,
): string | undefined {
  const [found, setFound] = useState<{ packId: string; postId: string }>();
  useEffect(() => {
    if (!needed) return;
    let current = true;
    const ask = async () => {
      const response = await fetch(
        `${runtimeConfig.apiBaseUrl}/trial-reply-posts/${packId}`,
        { credentials: "omit" },
      );
      if (!response.ok) return;
      const body = (await response.json()) as {
        data?: { postId?: unknown };
      } | null;
      const postId = body?.data?.postId;
      if (current && isPostId(postId)) setFound({ packId, postId });
    };
    ask().catch(() => undefined);
    return () => {
      current = false;
    };
  }, [packId, needed]);
  return found?.packId === packId ? found.postId : undefined;
}
