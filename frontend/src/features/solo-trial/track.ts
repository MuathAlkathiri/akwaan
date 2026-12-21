import { runtimeConfig } from "@/config/runtime-config";
import type { TrialPack } from "./pack";

/**
 * The anonymous daily counters, named as the backend names them
 * (`backend/src/modules/trial-counter/trial-counter.domain.ts`).
 */
export const TRIAL_EVENTS = [
  "open",
  "start",
  "finish-1",
  "finish-2",
  "finish-3",
  "complete",
  "player-won",
  "opponent-won",
  "draw",
  "share",
  "with-friends",
] as const;
export type TrialEvent = (typeof TRIAL_EVENTS)[number];

export const TRIAL_SOURCES = [
  "x",
  "snap",
  "tiktok",
  "instagram",
  "whatsapp",
  "friends",
  "home",
  "other",
] as const;
export type TrialSource = (typeof TRIAL_SOURCES)[number];

/** Where the visitor came from, as far as the link's `?from=` says. */
export function trialSource(search: string): TrialSource {
  const from = new URLSearchParams(search).get("from");
  return TRIAL_SOURCES.find((source) => source === from) ?? "other";
}

/** Counts one step. Never awaited and never heard from: play does not need it. */
export function trackTrial(
  pack: Pick<TrialPack, "id" | "version">,
  source: TrialSource,
  event: TrialEvent,
): void {
  try {
    void fetch(`${runtimeConfig.apiBaseUrl}/trial-counters`, {
      method: "POST",
      keepalive: true,
      credentials: "omit",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        packId: pack.id,
        version: pack.version,
        source,
        event,
      }),
    }).catch(() => undefined);
  } catch {
    // A missing or refused fetch costs a count, not the game.
  }
}
