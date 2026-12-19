import type { CandidateMediaSlot } from './candidate-media-plan';
import {
  PICTURE_FILE_REPEATED_IN_BATCH,
  PICTURE_REQUIRED_NOT_FOUND,
  PICTURE_SUBJECT_REPEATED_IN_BATCH,
} from './real-photo-batch';
import { AUDIO_REQUIRED_NOT_FOUND } from './required-media';

/**
 * Re-screening a question the media stage parked.
 *
 * The media stage parks a question with a blocking finding that the text
 * screen knows nothing about. A re-screen rebuilds the findings from the text
 * screen, so without this it loses the reason, and with it the only record of
 * whether the question may go back to review.
 */

const MISSING_MEDIA: ReadonlySet<string> = new Set([
  PICTURE_REQUIRED_NOT_FOUND,
  AUDIO_REQUIRED_NOT_FOUND,
]);
/** Nothing in a re-screen can show that the repeat is gone. */
const REPEATED_PICTURE: ReadonlySet<string> = new Set([
  PICTURE_SUBJECT_REPEATED_IN_BATCH,
  PICTURE_FILE_REPEATED_IN_BATCH,
]);

interface ParkedCandidate {
  status?: string | null;
  failureReason?: string | null;
  findings?: ReadonlyArray<{ code: string; message?: string }> | null;
  mediaPlan?: unknown;
  reviewEvents?: ReadonlyArray<{
    details?: unknown;
  }> | null;
  factVerification?: unknown;
  compatibilityEvaluation?: unknown;
}

const isParkingCode = (code: string): boolean =>
  MISSING_MEDIA.has(code) || REPEATED_PICTURE.has(code);

const requiredMediaFilled = (mediaPlan: unknown): boolean => {
  const required = (
    (Array.isArray(mediaPlan) ? mediaPlan : []) as CandidateMediaSlot[]
  ).filter((slot) => slot.required);
  return required.length > 0 && required.every((slot) => slot.asset?.url);
};

/**
 * The media stage's blocking findings that still hold, for a re-screen to
 * keep. A missing picture or sound holds while a required slot is empty.
 *
 * Re-screens before 2026-12-19 dropped the finding and left the question
 * parked; `failureReason` still names it (`CODE: message`). It is not read
 * once the question itself was rewritten, which is what withdraws it.
 */
export function standingParkedFindings(
  candidate: ParkedCandidate,
): Array<{ code: string; severity: 'blocking'; message: string }> {
  const parked = (candidate.findings ?? [])
    .filter(({ code }) => isParkingCode(code))
    .map(({ code, message }) => ({ code, message: message ?? '' }));
  if (!parked.length && candidate.status === 'screened_reject') {
    const [, code, message] =
      /^([A-Z_]+): ([\s\S]*)$/.exec(candidate.failureReason ?? '') ?? [];
    const rewritten = (candidate.reviewEvents ?? []).some(
      ({ details }) =>
        (details as { materialChange?: unknown } | null | undefined)
          ?.materialChange === true,
    );
    if (code && isParkingCode(code) && !rewritten)
      parked.push({ code, message });
  }
  const filled = requiredMediaFilled(candidate.mediaPlan);
  return parked
    .filter(({ code }) => !(filled && MISSING_MEDIA.has(code)))
    .map((finding) => ({ ...finding, severity: 'blocking' }));
}

/**
 * The status a pending question takes from a fresh re-screen. One that was
 * screened out and now passes goes back to where a person can decide on it:
 * `fact_blocked` when its fact check found a contradiction, else
 * `awaiting_review`. Any other status stands, and so does a rejection for
 * compatibility blockers, which leave no finding behind.
 */
export function statusAfterRescreen(
  candidate: ParkedCandidate,
  passed: boolean,
  compatibilityEvaluation: unknown = candidate.compatibilityEvaluation,
): string | null | undefined {
  if (!passed) return 'screened_reject';
  if (candidate.status !== 'screened_reject') return candidate.status;
  const blockers = (
    compatibilityEvaluation as {
      preDraft?: { blockers?: unknown[] };
    } | null
  )?.preDraft?.blockers;
  if (blockers?.length) return 'screened_reject';
  const facts = candidate.factVerification as { state?: string } | null;
  return facts?.state === 'CONTRADICTED' ? 'fact_blocked' : 'awaiting_review';
}
