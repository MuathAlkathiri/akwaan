import { SITE_URL } from "@/lib/site";

const POST_ID = /^[1-9]\d{0,18}$/;

/** Whether the server's answer is a post's number and nothing else. */
export const isPostId = (value: unknown): value is string =>
  typeof value === "string" && POST_ID.test(value);

/**
 * X's own composer, open on a reply to `postId` with the link already in it,
 * and with `text` when there is some. The player still posts it, from their own
 * account. https://docs.x.com/x-for-websites/post-button/guides/web-intent
 */
export function xReplyUrl(postId: string, path: string, text?: string): string {
  // `encodeURIComponent`, not URLSearchParams: a «+» for a space is shown as
  // it is by some versions of the app.
  const query = Object.entries({
    in_reply_to: postId,
    ...(text && { text }),
    url: `${SITE_URL}${path}`,
  })
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join("&");
  return `https://x.com/intent/tweet?${query}`;
}
