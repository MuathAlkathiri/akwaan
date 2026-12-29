import * as api from "./api";
import type { BulkApproveAndPublishItem, BulkApproveAndPublishItemResult } from "./api";
import { type OwnerRejectReason, rejectionBody } from "./reject-reasons";
import { MOVED_ON, NOT_SAVED, refusalText, saysMovedOn } from "./refusal-texts";
import type { ReviewCandidate } from "./types";

/**
 * One question's decision, step by step, for every screen that takes one. The
 * server still runs every gate: this only orders the calls and says in words
 * what came back.
 */

/**
 * The server's words, or plain ones when this page is newer than its server:
 * for the few minutes of a release the old one refuses the whole request.
 */
export const plainRefusal = (message: string): string =>
  /property \S+ should not exist/.test(message)
    ? "ما انحفظ القرار لأننا نحدّث الموقع. جرّب بعد دقيقتين."
    : message;

export const messageOf = (error: unknown): string => {
  const data = (error as { response?: { data?: RefusalBody } } | null)?.response?.data;
  // A validation error carries a list of messages.
  const message = [data?.message ?? []].flat().join("، ");
  return data?.reasons?.join("، ") || plainRefusal(message) || (error as Error)?.message || "تعذر التنفيذ";
};

/** A rejection the server refused: nothing was being published. */
export const NOT_REJECTED = "ما انحفظ الرفض.";

/** A refusal as the server sends it. The READY gate calls its blockers «issues». */
interface RefusalBody {
  code?: string;
  message?: string | string[];
  reasons?: string[];
  blockers?: Array<{ code?: string }>;
  issues?: Array<{ code?: string }>;
}

/**
 * Tells the server that this tap was made with what the search found in view.
 * Only for a screen that draws `SearchWarning` from this same question.
 */
export const warningShown = (candidate: ReviewCandidate): { searchContradictionShown?: true } =>
  candidate.searchContradiction ? { searchContradictionShown: true } : {};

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

/** A rule refuses with a 409 too. Only these say that the question moved on. */
export function isRevisionRace(error: unknown): boolean {
  const response = (error as { response?: { status?: number; data?: RefusalBody & { currentRevision?: unknown } } } | null)
    ?.response;
  const code = response?.data?.code;
  return (
    typeof response?.data?.currentRevision === "number" ||
    (response?.status === 409 &&
      (Boolean(code?.endsWith("REVISION_CONFLICT")) || saysMovedOn(messageOf(error), code)))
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

/** What a failed request means, in the owner's words. */
export function refusalOfError(error: unknown, otherwise?: string): string {
  if (isStaleDecision(error)) return MOVED_ON;
  const { status, data } =
    (error as { response?: { status?: number; data?: RefusalBody } } | null)?.response ?? {};
  // Without an answer the message is the browser's own, or a sentence of ours.
  if (isNetworkError(error)) return refusalText((error as Error)?.message, undefined, NOT_SAVED);
  const listed = data?.blockers ?? data?.issues ?? [];
  return refusalText(
    [messageOf(error), ...listed.map((entry) => entry.code).filter(Boolean)].join(" "),
    data?.code ?? (Number(status) >= 500 ? "UNKNOWN_ERROR" : undefined),
    otherwise,
  );
}

/** Why the server did not publish one question of a bulk accept, in the owner's words. */
export const refusalOfResult = (result: BulkApproveAndPublishItemResult | undefined): string =>
  typeof result?.currentRevision === "number"
    ? MOVED_ON
    : refusalText(result?.errorMessage, result?.errorCode);

const reasonOrThrow = (error: unknown, otherwise?: string): string => {
  if (isStaleDecision(error) || isNetworkError(error)) throw error;
  return refusalOfError(error, otherwise);
};

/**
 * Accepts one question, and marks it «عجبني» when asked to. Resolves to null,
 * or to why it was not published, in the owner's words.
 */
export async function acceptCandidate(
  candidate: ReviewCandidate,
  favourite = false,
): Promise<string | null> {
  try {
    const { results } = await api.bulkApproveAndPublishCandidates([
      {
        ...(await prepareBulkItem(candidate)),
        ...warningShown(candidate),
        ...(favourite ? { favourite: true } : {}),
      },
    ]);
    const result = results[0];
    if (result?.status === "approved") return null;
    if (typeof result?.currentRevision === "number") throw new StaleDecisionError(result.errorMessage);
    return refusalOfResult(result);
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
      rejectionBody(candidate.reviewRevision, reason.reasonCode, reason.detail, note, reason.blockSongs),
    );
    return null;
  } catch (error) {
    return reasonOrThrow(error, NOT_REJECTED);
  }
}
