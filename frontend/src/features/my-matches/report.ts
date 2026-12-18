import { SUPPORT_EMAIL } from "@/lib/support";
import type { MyMatchSummary } from "./types";

/**
 * The number a player quotes about a Match: the server's own when it sends
 * one, else the last six characters of the Match id, upper-cased — short
 * enough to read out, and enough to find the Match.
 */
export function matchNumberOf(
  match: Pick<MyMatchSummary, "matchId" | "matchNumber">,
): string {
  return match.matchNumber?.trim() || match.matchId.slice(-6).toUpperCase();
}

/**
 * «صار خلل؟»: an email already written, carrying the Match number. Nothing is
 * sent from here — it opens the player's mail app, like `moreMatchesMailto`.
 */
export function matchProblemMailto(matchNumber: string): string {
  const subject = `صار خلل في مباراة ${matchNumber}`;
  const body = [
    "هلا،",
    "",
    `رقم المباراة: ${matchNumber}`,
    "",
    "وش اللي صار:",
    "",
  ].join("\n");
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
