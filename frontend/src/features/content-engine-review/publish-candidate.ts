import * as api from "./api";
import type { BulkApproveAndPublishItem } from "./api";
import { type OwnerRejectReason, rejectionBody } from "./reject-reasons";
import type { ReviewCandidate } from "./types";

/**
 * One question's decision, step by step, for every screen that takes one. The
 * server still runs every gate: this only orders the calls and says in words
 * what came back.
 */

export const messageOf = (error: unknown): string => {
  const data = (error as { response?: { data?: { message?: string; reasons?: string[] } } })?.response?.data;
  return data?.reasons?.join("، ") || data?.message || (error as Error)?.message || "تعذر التنفيذ";
};

/** The question was decided or edited somewhere else since this card loaded. */
class StaleDecisionError extends Error {}

/** True when the server says the question moved on (HTTP 409 with currentRevision, or 404). */
export function isStaleDecision(error: unknown): boolean {
  if (error instanceof StaleDecisionError) return true;
  const response = (error as { response?: { status?: number; data?: { currentRevision?: unknown } } } | null)
    ?.response;
  return (
    response?.status === 404 ||
    (response?.status === 409 && typeof response.data?.currentRevision === "number")
  );
}

/** No answer from the server: the decision may or may not have been saved. */
const isNetworkError = (error: unknown): boolean =>
  !(error as { response?: unknown } | null)?.response;

const isComposerClearedSlot = (candidate: ReviewCandidate, slotKey: string): boolean => {
  const slot = (candidate.mediaPlan ?? []).find((entry) => entry.slotKey === slotKey);
  return Boolean(
    slot &&
      slot.status === "resolved" &&
      slot.asset?.url?.trim() &&
      slot.provenance?.provider === "akwaan-composer" &&
      slot.rights?.status === "CLEARED",
  );
};

/** The media the owner approves with the question, that the server does not approve by itself. */
export const mediaStepsOf = (candidate: ReviewCandidate) =>
  candidate.reviewStatus === "approved"
    ? []
    : (candidate.reviewEligibility?.quickReview?.mediaSteps ?? []).filter(
        (step) => step.review && !isComposerClearedSlot(candidate, step.slotKey),
      );

/** Reviews the media the quick path needs, and returns the bulk item. Throws when a media step fails. */
export async function prepareBulkItem(candidate: ReviewCandidate): Promise<BulkApproveAndPublishItem> {
  let mediaRevision = candidate.mediaReviewRevision ?? 0;
  for (const step of mediaStepsOf(candidate)) {
    const reviewed = await api.reviewCandidateMedia(candidate.candidateId, step.slotKey, {
      expectedMediaReviewRevision: mediaRevision,
      status: "approved",
    });
    mediaRevision = reviewed.mediaReviewRevision ?? mediaRevision + 1;
  }
  return {
    candidateId: candidate.candidateId,
    expectedRevision: candidate.reviewRevision,
    mediaReviewRevision: mediaRevision,
    approveComposerMedia: true,
  };
}

const reasonOrThrow = (error: unknown): string => {
  if (isStaleDecision(error) || isNetworkError(error)) throw error;
  return messageOf(error);
};

/** Accepts one question. Resolves to null, or to the reason it was not published. */
export async function acceptCandidate(candidate: ReviewCandidate): Promise<string | null> {
  try {
    const { results } = await api.bulkApproveAndPublishCandidates([await prepareBulkItem(candidate)]);
    const result = results[0];
    if (result?.status === "approved") return null;
    if (typeof result?.currentRevision === "number") throw new StaleDecisionError(result.errorMessage);
    return result?.errorMessage || result?.errorCode || "تعذر التنفيذ";
  } catch (error) {
    return reasonOrThrow(error);
  }
}

/** Rejects one question. Same result contract. */
export async function rejectWithReason(
  candidate: ReviewCandidate,
  reason: OwnerRejectReason,
  note?: string,
): Promise<string | null> {
  try {
    await api.rejectCandidate(
      candidate.candidateId,
      rejectionBody(candidate.reviewRevision, reason.reasonCode, reason.detail, note),
    );
    return null;
  } catch (error) {
    return reasonOrThrow(error);
  }
}
