import type { TrialPack } from "./pack";

/** The anonymous daily counters, named as the backend names them. */
export const TRIAL_EVENTS = [
  "open",
  "start",
  "finish-1",
  "finish-2",
  "finish-3",
  "complete",
  "share",
  "with-friends",
] as const;
export type TrialEvent = (typeof TRIAL_EVENTS)[number];

export function trackTrial(_pack: TrialPack, _event: TrialEvent): void {}
