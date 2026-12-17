import type { CandidateMediaSlot, ReviewCandidate } from "./types";
import { YOUTUBE_PROVIDER } from "./youtube-audio-suggestion";

/**
 * `ready`: prepared clips to hear. `preparing`: the fetch tool has not
 * finished this slot yet. `manual`: it finished with no clip, so the owner
 * picks from today's result list.
 */
export type VoiceReviewState = "ready" | "preparing" | "manual";

export interface VoiceReviewItem {
  candidate: ReviewCandidate;
  slot: CandidateMediaSlot;
  state: VoiceReviewState;
}

const STATE_ORDER: Record<VoiceReviewState, number> = {
  ready: 0,
  preparing: 1,
  manual: 2,
};

/**
 * The slot a voice question still needs a sound for: one the server marks as a
 * spoken line (`voiceClip`, the only slots the fetch tool prepares), with no
 * asset, YouTube results offered, and no result already chosen by hand (that
 * one waits for the fetch tool, which never prepares it, so it belongs to the
 * batch screen). Game sounds and songs stay on the batch screen.
 */
export const voiceSlotOf = (
  candidate: ReviewCandidate,
): CandidateMediaSlot | undefined =>
  (candidate.mediaPlan ?? []).find(
    (slot) =>
      slot.voiceClip === true &&
      !slot.asset?.url?.trim() &&
      !slot.pendingFetch &&
      (slot.suggestions ?? []).some(
        (suggestion) => suggestion.provider === YOUTUBE_PROVIDER,
      ),
  );

const stateOf = (slot: CandidateMediaSlot): VoiceReviewState =>
  slot.preparedClips?.length ? "ready" : slot.preparation ? "manual" : "preparing";

/** The voice questions to review: ready, then preparing, then manual. */
export function voiceReviewQueue(candidates: ReviewCandidate[]): VoiceReviewItem[] {
  const items: VoiceReviewItem[] = [];
  for (const candidate of candidates) {
    if (candidate.reviewStatus !== "pending" || candidate.publishedContentItemId) continue;
    const slot = voiceSlotOf(candidate);
    if (slot) items.push({ candidate, slot, state: stateOf(slot) });
  }
  // Array.prototype.sort is stable, so order within a group is kept.
  return items.sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state]);
}
